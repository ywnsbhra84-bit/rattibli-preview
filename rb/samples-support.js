/* رتّبلي — Shared Interactive Real Work Samples Reader (RBSamples) + Customer Support & Revision Guarantee (RBSupport)
 * Easy to maintain: to replace any sample with real customer files later, just edit RBSamples.FILES below. */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ==========================================================================
   * 1. REAL WORK SAMPLES DATA (Replace or add files here anytime!)
   * ========================================================================== */
  const FILES = [
    {
      id: 'rep_sci',
      cat: 'report',
      shortTitle: 'تقرير جامعي علمي',
      shortSub: '٦ صفحات · جدول ومصادر',
      typeLabel: 'PDF / Word · ٦ صفحات',
      accent: '#0D5C75',
      title: 'تقرير جامعي علمي متكامل',
      subtitle: 'الأحياء المجهرية وتطبيقاتها الطبية والصناعية',
      highlights: 'غلاف رسمي + فهرس + فصول + جدول + رسم بياني + مصادر [1]–[6]',
      thumbBg: 'linear-gradient(145deg,#0D5C75,#073848)',
      thumbSub: 'كلية العلوم · جامعة بغداد',
      artBg: '#E6F5F9',
      artSvg: '<svg viewBox="0 0 100 125" width="100%" height="100%"><rect width="100" height="32" fill="#0D5C75"/><rect y="30" width="100" height="4" fill="#F0B429"/><rect x="18" y="10" width="64" height="6" rx="3" fill="#fff"/><rect x="28" y="20" width="44" height="4" rx="2" fill="#F0B429"/><rect x="12" y="44" width="76" height="22" rx="6" fill="#fff" stroke="#0D5C75" stroke-width="1.3"/><rect x="22" y="51" width="56" height="5" rx="2.5" fill="#0D5C75"/><rect x="28" y="59" width="44" height="3.5" rx="1.7" fill="#1790B0"/><rect x="18" y="76" width="64" height="36" rx="7" fill="#fff" stroke="#CBD5E1"/><rect x="30" y="96" width="40" height="5" rx="2.5" fill="#0D5C75"/></svg>',
      ctaLabel: 'اصنع تقريراً علمياً مثل هذا الآن ‹',
      ctaAction: 'new_report',
      pages: [
        {
          name: '١. الغلاف',
          html: `<article class="rbs-doc" style="border:2px solid #0D5C75">
            <div style="background:linear-gradient(135deg,#0D5C75,#063443);color:#fff;padding:22px 18px;text-align:center;border-bottom:5px solid #F0B429">
              <div style="font-size:12px;color:#F7CE68;font-weight:800">جمهورية العراق · وزارة التعليم العالي والبحث العلمي</div>
              <div style="font-size:15px;font-weight:900;margin-top:4px;font-family:'Cairo',sans-serif">جامعة بغداد — كلية العلوم</div>
              <div style="font-size:12.5px;opacity:.9;margin-top:2px">قسم علوم الحياة</div>
            </div>
            <div style="padding:24px 20px;text-align:center">
              <div style="display:inline-block;background:#E6F5F9;color:#0D5C75;font-size:12px;font-weight:800;padding:4px 14px;border-radius:999px;margin-bottom:14px">تقرير علمي أكاديمي</div>
              <div style="background:#F8FDFE;border:1.5px solid #1790B0;border-radius:14px;padding:16px 14px;margin-bottom:20px">
                <h2 style="font-family:'Cairo',sans-serif;font-size:18px;font-weight:900;color:#0D5C75;margin:0;line-height:1.5">الأحياء المجهرية وتطبيقاتها الطبية والصناعية الحديثة</h2>
                <div style="font-size:12px;color:#64748B;margin-top:6px">Microorganisms and Their Modern Medical &amp; Industrial Applications</div>
              </div>
              <div style="text-align:right;font-size:13.5px;line-height:2.05;border:1px solid #CBD5E1;border-radius:12px;padding:13px 15px;margin-bottom:18px;background:#FFFFFF">
                <div><b style="color:#0D5C75">إعداد الطالب:</b> يونس بحر يوسف</div>
                <div><b style="color:#0D5C75">القسم:</b> علوم الحياة</div>
                <div><b style="color:#0D5C75">المرحلة:</b> الثالثة — الدراسة الصباحية</div>
                <div><b style="color:#0D5C75">العام الدراسي:</b> 2025 – 2026</div>
              </div>
              <div style="padding-top:12px;border-top:2px solid #F0B429">
                <div style="font-size:12.5px;color:#64748B;font-weight:700">بإشراف</div>
                <div style="font-family:'Cairo',sans-serif;font-size:18px;font-weight:900;color:#0D5C75;margin-top:3px">أ.د. محمد كريم العاني</div>
              </div>
            </div>
          </article>`
        },
        {
          name: '٢. الفهرس',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:2px solid #0D5C75;color:#0D5C75"><b>الأحياء المجهرية وتطبيقاتها الطبية والصناعية</b><span>صفحة ٢</span></div>
            <h2 class="rbs-dh2" style="color:#0D5C75;border-right:4px solid #F0B429">فهرس المحتويات</h2>
            <div style="display:flex;flex-direction:column;gap:9px;font-size:13px">
              <div style="display:flex;justify-content:space-between;padding:9px 12px;background:#F8FAFC;border-radius:9px;border:1px solid #E2E8F0"><b>١. الفصل الأول: المقدمة والمفهوم العلمي</b><span style="color:#0D5C75;font-weight:800">٣</span></div>
              <div style="display:flex;justify-content:space-between;padding:9px 12px;background:#FFFFFF;border-radius:9px;border:1px solid #E2E8F0"><span>١.١ لمحة تاريخية وتطوّر علم الأحياء المجهرية</span><span style="color:#64748B;font-weight:700">٣</span></div>
              <div style="display:flex;justify-content:space-between;padding:9px 12px;background:#F8FAFC;border-radius:9px;border:1px solid #E2E8F0"><b>٢. الفصل الثاني: التصنيف العلمي والمقارنة</b><span style="color:#0D5C75;font-weight:800">٤</span></div>
              <div style="display:flex;justify-content:space-between;padding:9px 12px;background:#F8FAFC;border-radius:9px;border:1px solid #E2E8F0"><b>٣. الفصل الثالث: التطبيقات العملية والاستنتاجات</b><span style="color:#0D5C75;font-weight:800">٥</span></div>
              <div style="display:flex;justify-content:space-between;padding:9px 12px;background:#FFFBEB;border-radius:9px;border:1px solid #FDE68A"><b>٤. قائمة المصادر والمراجع العلمية (APA)</b><span style="color:#B45309;font-weight:800">٦</span></div>
            </div>
            <div style="margin-top:16px;padding:11px 13px;background:#F2FAFC;border-radius:10px;border-right:4px solid #1790B0;font-size:12.5px;line-height:1.8;color:#334155">
              <b>ملاحظة التنسيق:</b> الـ PDF نص حقيقي قابل للتحديد والنسخ والبحث، مع توثيق تلقائي داخل المتن [1] [2] ومصادر بآخر التقرير.
            </div>
            <div class="rbs-dftr"><span>جامعة بغداد — كلية العلوم</span><span>٢</span></div>
          </article>`
        },
        {
          name: '٣. الفصل الأول',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:1.5px solid #CBD5E1;color:#64748B"><b style="color:#0D5C75">الفصل الأول: المقدمة والمفاهيم الأساسية</b><span>قسم علوم الحياة</span></div>
            <h2 class="rbs-dh2" style="color:#0D5C75;border-right:4px solid #1790B0">١.١ مقدمة حول الأحياء المجهرية</h2>
            <p class="rbs-dp">تُعرّف الأحياء المجهرية (Microorganisms) بأنها كائنات حية دقيقة للغاية لا يمكن رؤيتها بالعين المجردة، وتتطلب استخدام المجهر الضوئي أو الإلكتروني لدراسة تراكيبها الخلوية ووظائفها الحيوية [1]. وتشمل البكتيريا والفطريات المجهرية والطلائعيات والطحالب الدقيقة، فضلاً عن الفيروسات [2].</p>
            <p class="rbs-dp">تُشير الدراسات الحديثة إلى أن أكثر من 95% من الأحياء المجهرية تُعد نافعة أو محايدة بيئياً، وتُشكّل الركيزة الأساسية لدورات الكربون والنيتروجين وتدخل مباشرةً في الصناعات الدوائية والغذائية [3].</p>
            <div style="background:#F2FAFC;border:1px solid #BAE6FD;border-right:4px solid #0D5C75;border-radius:10px;padding:11px 13px;margin:10px 0;font-size:12.5px;line-height:1.85">
              <b style="color:#0D5C75;display:block;margin-bottom:4px">الخصائص المميزة للأحياء المجهرية:</b>
              • سرعة التكاثر العالية وقدرتها الفائقة على التكيّف مع الظروف البيئية.<br>
              • تنوّع مسارات الأيض الخلوي لإنتاج الإنزيمات والمضادات الحيوية.<br>
              • دور محوري في التوازن المناعي للإنسان عبر الميكروبيوم المعوي [2].
            </div>
            <div class="rbs-dftr"><span>الأحياء المجهرية وتطبيقاتها الطبية والصناعية</span><span>٣</span></div>
          </article>`
        },
        {
          name: '٤. جدول ومخطط',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:1.5px solid #CBD5E1;color:#64748B"><b style="color:#0D5C75">الفصل الثاني: التصنيف والمقارنة المخبرية</b><span>قسم علوم الحياة</span></div>
            <h2 class="rbs-dh2" style="color:#0D5C75;border-right:4px solid #1790B0">٢.١ مقارنة المجاميع المجهرية الرئيسية</h2>
            <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:14px">
              <thead><tr style="background:#0D5C75;color:#fff"><th style="padding:7px 5px">المجموعة</th><th style="padding:7px 5px">النواة</th><th style="padding:7px 5px">مثال</th><th style="padding:7px 5px">الأهمية التطبيقية</th></tr></thead>
              <tbody>
                <tr style="background:#F2FAFC"><td style="padding:6px 5px;border:1px solid #CBD5E1;font-weight:700">البكتيريا</td><td style="padding:6px 5px;border:1px solid #CBD5E1">بدائية</td><td style="padding:6px 5px;border:1px solid #CBD5E1" dir="ltr">Lactobacillus</td><td style="padding:6px 5px;border:1px solid #CBD5E1">الألبان والأنسولين [1]</td></tr>
                <tr><td style="padding:6px 5px;border:1px solid #CBD5E1;font-weight:700">الفطريات</td><td style="padding:6px 5px;border:1px solid #CBD5E1">حقيقية</td><td style="padding:6px 5px;border:1px solid #CBD5E1" dir="ltr">Penicillium</td><td style="padding:6px 5px;border:1px solid #CBD5E1">المضادات الحيوية [3]</td></tr>
                <tr style="background:#F2FAFC"><td style="padding:6px 5px;border:1px solid #CBD5E1;font-weight:700">الطحالب</td><td style="padding:6px 5px;border:1px solid #CBD5E1">حقيقية</td><td style="padding:6px 5px;border:1px solid #CBD5E1" dir="ltr">Spirulina</td><td style="padding:6px 5px;border:1px solid #CBD5E1">الوقود الحيوي [4]</td></tr>
              </tbody>
            </table>
            <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px">
              <div style="font-size:12.5px;font-weight:800;color:#0D5C75;margin-bottom:10px">شكل (١): نسبة توظيف الأحياء المجهرية في القطاعات الحديثة</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px">
                <div><div style="display:flex;justify-content:space-between;margin-bottom:3px"><b>الصناعات الدوائية</b><b style="color:#0D5C75">42%</b></div><div style="height:10px;background:#E2E8F0;border-radius:999px;overflow:hidden"><div style="width:84%;height:100%;background:#0D5C75;border-radius:999px"></div></div></div>
                <div><div style="display:flex;justify-content:space-between;margin-bottom:3px"><b>الصناعات الغذائية</b><b style="color:#108A78">28%</b></div><div style="height:10px;background:#E2E8F0;border-radius:999px;overflow:hidden"><div style="width:56%;height:100%;background:#108A78;border-radius:999px"></div></div></div>
                <div><div style="display:flex;justify-content:space-between;margin-bottom:3px"><b>معالجة المياه والبيئة</b><b style="color:#B45309">18%</b></div><div style="height:10px;background:#E2E8F0;border-radius:999px;overflow:hidden"><div style="width:36%;height:100%;background:#F0B429;border-radius:999px"></div></div></div>
                <div><div style="display:flex;justify-content:space-between;margin-bottom:3px"><b>الزراعة والطاقة الحيوية</b><b style="color:#4F46E5">12%</b></div><div style="height:10px;background:#E2E8F0;border-radius:999px;overflow:hidden"><div style="width:24%;height:100%;background:#6366F1;border-radius:999px"></div></div></div>
              </div>
            </div>
            <div class="rbs-dftr"><span>الأحياء المجهرية وتطبيقاتها الطبية والصناعية</span><span>٤</span></div>
          </article>`
        },
        {
          name: '٥. التطبيقات والنتائج',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:1.5px solid #CBD5E1;color:#64748B"><b style="color:#0D5C75">الفصل الثالث: التطبيقات العملية والاستنتاجات</b><span>قسم علوم الحياة</span></div>
            <h2 class="rbs-dh2" style="color:#0D5C75;border-right:4px solid #1790B0">٣.١ أبرز التطبيقات الطبية والصناعية</h2>
            <div style="display:grid;gap:9px;margin-bottom:14px">
              <div style="padding:10px 12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;font-size:12.5px;line-height:1.8"><b style="color:#0D5C75">١. إنتاج المضادات الحيوية والهرمونات:</b> نجحت الهندسة الوراثية في توظيف بكتيريا <i dir="ltr">E. coli</i> لإنتاج الأنسولين البشري بنقاء عالٍ وتكلفة منخفضة، إلى جانب استخلاص البنسلين من الفطريات [3][5].</div>
              <div style="padding:10px 12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;font-size:12.5px;line-height:1.8"><b style="color:#0D5C75">٢. المعالجة الحيوية للبيئة:</b> تُستخدم سلالات بكتيرية متخصصة لتفكيك البقع النفطية وتنقية مياه الصرف الصحي بأمان بيئي كامل [4].</div>
            </div>
            <h2 class="rbs-dh2" style="color:#0D5C75;border-right:4px solid #F0B429">٣.٢ الاستنتاجات</h2>
            <p class="rbs-dp">يؤكد التقرير أن الاستثمار في تقنيات الأحياء المجهرية يمثّل حلاً مستداماً لتحديات الأمن الدوائي والبيئي، ويوصي بتوسيع المختبرات التطبيقية في الجامعات العراقية لتدريب الطلبة على تقنيات العزل والتشخيص الجزيئي [6].</p>
            <div class="rbs-dftr"><span>الأحياء المجهرية وتطبيقاتها الطبية والصناعية</span><span>٥</span></div>
          </article>`
        },
        {
          name: '٦. المصادر',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:2px solid #0D5C75;color:#0D5C75"><b>قائمة المصادر والمراجع (APA)</b><span>صفحة ٦</span></div>
            <h2 class="rbs-dh2" style="color:#0D5C75;border-right:4px solid #F0B429">المصادر المعتمدة في التقرير</h2>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;line-height:1.75;color:#1E293B">
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#F8FAFC;border-radius:9px;border:1px solid #E2E8F0"><b>[1]</b> Madigan, M. T., Bender, K. S., Buckley, D. H., &amp; Stahl, D. A. (2021). <i>Brock Biology of Microorganisms</i> (16th ed.). Pearson.</div>
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#FFFFFF;border-radius:9px;border:1px solid #E2E8F0"><b>[2]</b> Tortora, G. J., Funke, B. R., &amp; Case, C. L. (2022). <i>Microbiology: An Introduction</i> (13th ed.). Pearson.</div>
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#F8FAFC;border-radius:9px;border:1px solid #E2E8F0"><b>[3]</b> Tyagi, R. (2023). <i>Pharmaceutical Microbiology and Biotechnology</i>. Academic Press.</div>
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#FFFFFF;border-radius:9px;border:1px solid #E2E8F0"><b>[4]</b> Kumar, S., &amp; Singh, A. (2020). Bioremediation Using Microalgae. <i>J. Environmental Biology</i>, 41(3), 512–520.</div>
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#F8FAFC;border-radius:9px;border:1px solid #E2E8F0"><b>[5]</b> Walsh, G. (2022). <i>Biopharmaceuticals: Biochemistry and Biotechnology</i>. Wiley-Blackwell.</div>
              <div style="padding:8px 11px;background:#FFFFFF;border-radius:9px;border:1px solid #E2E8F0"><b>[6]</b> الجبوري، كريم محمد (2024). <i>أساسيات علم الأحياء المجهرية التطبيقي</i>. دار الكتب الجامعية، بغداد.</div>
            </div>
            <div class="rbs-dftr"><span>نهاية التقرير — رتّبلي</span><span>٦</span></div>
          </article>`
        }
      ]
    },
    {
      id: 'rep_fem',
      cat: 'report',
      shortTitle: 'تقرير بناتي ناعم',
      shortSub: '٥ صفحات · وردي باستيل',
      typeLabel: 'PDF / Word · ٥ صفحات',
      accent: '#A84468',
      title: 'تقرير بناتي أنيق (وردي باستيل)',
      subtitle: 'العناية بالبشرة ومضادات الأكسدة الطبيعية',
      highlights: 'غلاف ناعم بلمسة ذهبية + فهرس + جدول مقارنة + توصيات + مصادر',
      thumbBg: 'linear-gradient(145deg,#A84468,#D9789B)',
      thumbSub: 'كلية الصيدلة · تصميم باستيل ناعم',
      artBg: 'linear-gradient(155deg,#FFF7FA,#FCECF2)',
      artSvg: '<svg viewBox="0 0 100 125" width="100%" height="100%"><path d="M0 0H100V34Q50 48 0 34Z" fill="#A84468"/><circle cx="50" cy="34" r="11" fill="#fff" stroke="#F0C47F" stroke-width="2.5"/><rect x="20" y="56" width="60" height="7" rx="3.5" fill="#A84468"/><rect x="28" y="68" width="44" height="4" rx="2" fill="#D9789B"/><rect x="14" y="84" width="72" height="26" rx="8" fill="#fff" stroke="#D9789B" stroke-width="1.2"/></svg>',
      ctaLabel: 'اصنع تقريراً بتصميم بناتي ناعم ‹',
      ctaAction: 'new_report',
      pages: [
        {
          name: '١. الغلاف البناتي',
          html: `<article class="rbs-doc" style="background:#FFF9FB;border:2px solid #D9789B">
            <div style="background:linear-gradient(135deg,#9B355B,#D9789B);color:#fff;padding:24px 18px 28px;border-radius:0 0 44px 44px;text-align:center">
              <div style="font-size:12px;color:#FDE8EF;font-weight:700">جامعة المستنصرية · كلية الصيدلة</div>
              <div style="font-family:'Cairo',sans-serif;font-size:19px;font-weight:900;margin-top:8px;line-height:1.45">العناية بالبشرة ومضادات الأكسدة الطبيعية</div>
              <div style="font-size:12px;opacity:.9;margin-top:5px">تقرير علمي في الصيدلة السريرية والتجميلية</div>
            </div>
            <div style="padding:20px 20px;text-align:center">
              <div style="background:#FFFFFF;border:1.5px solid #F2C4D4;border-radius:14px;padding:14px 15px;text-align:right;font-size:13.5px;line-height:2.05;margin-bottom:18px">
                <div><b style="color:#9B355B">إعداد الطالبة:</b> نور الهدى محمد العاني</div>
                <div><b style="color:#9B355B">القسم:</b> الصيدلة السريرية</div>
                <div><b style="color:#9B355B">المرحلة:</b> الرابعة — الدراسة الصباحية</div>
                <div><b style="color:#9B355B">العام الدراسي:</b> 2025 – 2026</div>
              </div>
              <div style="padding-top:10px;border-top:1.5px solid #EAB36B">
                <div style="font-size:12.5px;color:#A84468;font-weight:700">بإشراف</div>
                <div style="font-family:'Cairo',sans-serif;font-size:18px;font-weight:900;color:#6E2340;margin-top:3px">د. سارة أحمد الجبوري</div>
              </div>
            </div>
          </article>`
        },
        {
          name: '٢. المقدمة',
          html: `<article class="rbs-doc" style="background:#FFFDFE;padding:20px 18px;border:1.5px solid #F2C4D4">
            <div class="rbs-dhdr" style="border-bottom:1.5px solid #F2C4D4;color:#A84468"><b>العناية بالبشرة ومضادات الأكسدة</b><span>كلية الصيدلة</span></div>
            <div style="display:inline-block;background:#FCECF2;color:#9B355B;font-family:'Cairo',sans-serif;font-weight:800;font-size:13.5px;padding:5px 15px;border-radius:999px;margin-bottom:11px">١. المقدمة وآلية الإجهاد التأكسدي</div>
            <p class="rbs-dp">يتعرض الجلد يومياً لعوامل بيئية متعدّدة مثل الأشعة فوق البنفسجية والتلوّث الهوائي، مما يؤدي إلى تكوّن الجذور الحرّة التي تُسرّع شيخوخة الخلايا وتضعف ألياف الكولاجين [1].</p>
            <p class="rbs-dp">تعمل مضادات الأكسدة الطبيعية كخط دفاع أول عبر معادلة هذه الجذور الحرّة، وتُظهر الأبحاث الصيدلانية الحديثة أن استخدامها الموضعي والغذائي يحسّن مرونة البشرة ويقلّل التصبغات [2].</p>
            <div style="background:#FFF5F8;border:1px solid #F2C4D4;border-right:4px solid #A84468;border-radius:12px;padding:11px 13px;font-size:12.5px;line-height:1.85">
              <b style="color:#6E2340">خلاصة سريرية مهمة:</b> دمج فيتامين C بتركيز 15% مع فيتامين E وحمض الفيروليك يرفع الحماية الضوئية للبشرة بمقدار ٤ أضعاف [2].
            </div>
            <div class="rbs-dftr"><span>نور الهدى محمد العاني</span><span>٢</span></div>
          </article>`
        },
        {
          name: '٣. جدول الفيتامينات',
          html: `<article class="rbs-doc" style="background:#FFFDFE;padding:20px 18px;border:1.5px solid #F2C4D4">
            <div class="rbs-dhdr" style="border-bottom:1.5px solid #F2C4D4;color:#A84468"><b>مقارنة أبرز مضادات الأكسدة</b><span>صفحة ٣</span></div>
            <h2 class="rbs-dh2" style="color:#9B355B;border-right:4px solid #D9789B">٢. أبرز المركّبات الفعّالة وتأثيرها</h2>
            <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:14px">
              <tr style="background:#A84468;color:#fff"><th style="padding:7px">المركّب</th><th style="padding:7px">التركيز المثالي</th><th style="padding:7px">الفائدة الأساسية</th></tr>
              <tr style="background:#FFF7FA"><td style="padding:7px;border:1px solid #F2C4D4;font-weight:700">فيتامين C</td><td style="padding:7px;border:1px solid #F2C4D4">10% – 20%</td><td style="padding:7px;border:1px solid #F2C4D4">تفتيح البشرة وتحفيز الكولاجين [1]</td></tr>
              <tr><td style="padding:7px;border:1px solid #F2C4D4;font-weight:700">النياسيناميد</td><td style="padding:7px;border:1px solid #F2C4D4">4% – 5%</td><td style="padding:7px;border:1px solid #F2C4D4">تقوية الحاجز الجلدي وتقليل الاحمرار [3]</td></tr>
              <tr style="background:#FFF7FA"><td style="padding:7px;border:1px solid #F2C4D4;font-weight:700">الريسفيراترول</td><td style="padding:7px;border:1px solid #F2C4D4">1% – 3%</td><td style="padding:7px;border:1px solid #F2C4D4">مكافحة الشيخوخة وحماية الخلايا [2]</td></tr>
            </table>
            <div class="rbs-dftr"><span>نور الهدى محمد العاني</span><span>٣</span></div>
          </article>`
        },
        {
          name: '٤. التوصيات',
          html: `<article class="rbs-doc" style="background:#FFFDFE;padding:20px 18px;border:1.5px solid #F2C4D4">
            <div class="rbs-dhdr" style="border-bottom:1.5px solid #F2C4D4;color:#A84468"><b>الإرشادات الصيدلانية والتوصيات</b><span>صفحة ٤</span></div>
            <h2 class="rbs-dh2" style="color:#9B355B;border-right:4px solid #D9789B">٣. التوصيات العلمية للاستخدام الآمن</h2>
            <div style="display:grid;gap:9px;font-size:12.5px;line-height:1.8">
              <div style="padding:10px 12px;border-radius:10px;background:#FFF7FA;border:1px solid #F2C4D4"><b>١. الحفظ الصحيح:</b> تُحفظ مستحضرات فيتامين C في عبوات معتمة بعيداً عن الضوء والحرارة.</div>
              <div style="padding:10px 12px;border-radius:10px;background:#FFFFFF;border:1px solid #F2C4D4"><b>٢. الواقي الشمسي:</b> مضادات الأكسدة تُكمل دور الواقي الشمسي (SPF 50) ولا تغني عنه.</div>
              <div style="padding:10px 12px;border-radius:10px;background:#FFF7FA;border:1px solid #F2C4D4"><b>٣. التدرّج بالتركيز:</b> البدء بتركيز منخفض للبشرة الحساسة وتجنّب الخلط العشوائي مع الأحماض القوية.</div>
            </div>
            <div class="rbs-dftr"><span>نور الهدى محمد العاني</span><span>٤</span></div>
          </article>`
        },
        {
          name: '٥. المصادر',
          html: `<article class="rbs-doc" style="background:#FFFDFE;padding:20px 18px;border:1.5px solid #F2C4D4">
            <div class="rbs-dhdr" style="border-bottom:2px solid #A84468;color:#A84468"><b>المصادر والمراجع</b><span>صفحة ٥</span></div>
            <div style="display:grid;gap:8px;font-size:12px;line-height:1.75">
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#FFF7FA;border-radius:9px;border:1px solid #F2C4D4"><b>[1]</b> Pullar, J. M., Carr, A. C., &amp; Vissers, M. (2017). The Roles of Vitamin C in Skin Health. <i>Nutrients</i>, 9(8), 866.</div>
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#FFFFFF;border-radius:9px;border:1px solid #F2C4D4"><b>[2]</b> Lin, F. H. et al. (2020). Ferulic Acid Stabilizes Vitamins C and E and Doubles Photoprotection. <i>J. Invest. Dermatol</i>.</div>
              <div dir="ltr" style="text-align:left;padding:8px 11px;background:#FFF7FA;border-radius:9px;border:1px solid #F2C4D4"><b>[3]</b> Draelos, Z. D. (2021). <i>Cosmeceuticals: Procedures in Cosmetic Dermatology</i>. Elsevier.</div>
            </div>
            <div class="rbs-dftr"><span>نهاية التقرير — تصميم باستيل ناعم</span><span>٥</span></div>
          </article>`
        }
      ]
    },
    {
      id: 'ppt_dark',
      cat: 'ppt',
      shortTitle: 'عرض بوربوينت داكن',
      shortSub: '٥ شرائح مناقشة 16:9',
      typeLabel: 'PowerPoint · ٥ شرائح',
      accent: '#1E293B',
      title: 'عرض PowerPoint داكن للمناقشة',
      subtitle: 'الذكاء الاصطناعي في تشخيص الصور الطبية',
      highlights: 'شرائح داكنة مريحة للداتاشو + مخطط منهجية + رسم بياني + شريحة ختام',
      thumbBg: 'linear-gradient(145deg,#0B1325,#1E293B)',
      thumbSub: 'وضع قاعات المناقشة · دقة عرض عالية',
      artBg: 'linear-gradient(150deg,#0F172A,#1E293B)',
      artSvg: '<svg viewBox="0 0 100 125" width="100%" height="100%"><rect x="10" y="14" width="44" height="6" rx="3" fill="#38BDF8"/><rect x="10" y="26" width="76" height="8" rx="4" fill="#fff"/><rect x="10" y="42" width="80" height="34" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-opacity=".5"/><circle cx="30" cy="59" r="10" fill="#10B981"/><rect x="46" y="53" width="34" height="4" rx="2" fill="#CBD5E1"/><rect x="46" y="62" width="24" height="4" rx="2" fill="#64748B"/><rect x="10" y="86" width="80" height="24" rx="8" fill="#1E293B"/></svg>',
      ctaLabel: 'اصنع عرض بوربوينت داكن الآن ‹',
      ctaAction: 'new_report',
      pages: [
        {
          name: '١. العنوان',
          html: `<article class="rbs-slide" style="background:linear-gradient(140deg,#091124,#16264A);padding:24px 22px;justify-content:center;position:relative">
            <div style="position:absolute;top:14px;left:16px;font-size:12px;color:#F0B429;font-weight:800;padding:3px 10px;border-radius:999px;background:rgba(240,180,41,0.14);border:1px solid rgba(240,180,41,0.35)">وضع قاعات المناقشة</div>
            <div style="width:60px;height:5px;background:#10B981;border-radius:999px;margin-bottom:12px"></div>
            <h2 style="font-family:'Cairo',sans-serif;font-size:20px;font-weight:900;line-height:1.45;margin:0;color:#FFFFFF">توظيف الذكاء الاصطناعي في تشخيص الصور الطبية المبكّر</h2>
            <p style="font-size:13px;color:#CBD5E1;margin:12px 0 0">إعداد الطالب: علي حسن كريم · قسم هندسة الحاسوب</p>
            <div style="font-size:13.5px;color:#F7CE68;font-weight:800;margin-top:6px">إشراف: أ.م.د. طارق سلمان الدوري · ٢٠٢٦</div>
          </article>`
        },
        {
          name: '٢. مشكلة البحث',
          html: `<article class="rbs-slide" style="background:#0F172A;padding:20px;justify-content:space-between">
            <div style="font-family:'Cairo',sans-serif;font-size:15.5px;font-weight:900;color:#38BDF8;border-bottom:1px solid #1E293B;padding-bottom:7px">١. مشكلة البحث وأهداف المشروع</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:9px">
              <div style="background:#1E293B;border:1px solid #334155;border-radius:11px;padding:11px;border-top:3px solid #F0B429"><div style="font-size:13px;font-weight:800;color:#F7CE68;margin-bottom:4px">التحدي الحالي</div><div style="font-size:12px;color:#CBD5E1;line-height:1.6">تأخر قراءة الأشعة بسبب ضغط الأعداد بالمستشفيات.</div></div>
              <div style="background:#1E293B;border:1px solid #334155;border-radius:11px;padding:11px;border-top:3px solid #38BDF8"><div style="font-size:13px;font-weight:800;color:#38BDF8;margin-bottom:4px">الحل المقترح</div><div style="font-size:12px;color:#CBD5E1;line-height:1.6">نموذج تعلّم عميق يصنّف الصور الطبية خلال ثوانٍ.</div></div>
              <div style="background:#1E293B;border:1px solid #334155;border-radius:11px;padding:11px;border-top:3px solid #10B981"><div style="font-size:13px;font-weight:800;color:#34D399;margin-bottom:4px">الأثر المباشر</div><div style="font-size:12px;color:#CBD5E1;line-height:1.6">مساعدة الطبيب وتقليل هامش الخطأ البشري.</div></div>
            </div>
            <div style="font-size:12px;color:#64748B;display:flex;justify-content:space-between"><span>شريحة ٢ / ٥</span><span>قسم هندسة الحاسوب</span></div>
          </article>`
        },
        {
          name: '٣. المنهجية',
          html: `<article class="rbs-slide" style="background:#0F172A;padding:20px;justify-content:space-between">
            <div style="font-family:'Cairo',sans-serif;font-size:15.5px;font-weight:900;color:#38BDF8;border-bottom:1px solid #1E293B;padding-bottom:7px">٢. مراحل بناء وتدريب النموذج</div>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:9px">
              <div style="background:#1E293B;border-radius:11px;padding:11px;border-right:3px solid #38BDF8"><b style="color:#38BDF8">01 · جمع البيانات:</b> <span style="font-size:12px;color:#CBD5E1">1,200 صورة طبية معتمدة</span></div>
              <div style="background:#1E293B;border-radius:11px;padding:11px;border-right:3px solid #818CF8"><b style="color:#818CF8">02 · تنظيف الصور:</b> <span style="font-size:12px;color:#CBD5E1">تحسين التباين وإزالة الضوضاء</span></div>
              <div style="background:#1E293B;border-radius:11px;padding:11px;border-right:3px solid #34D399"><b style="color:#34D399">03 · تدريب CNN:</b> <span style="font-size:12px;color:#CBD5E1">50 حقبة تدريب وتحقق متقاطع</span></div>
              <div style="background:#1E293B;border-radius:11px;padding:11px;border-right:3px solid #F7CE68"><b style="color:#F7CE68">04 · التقييم السريري:</b> <span style="font-size:12px;color:#CBD5E1">دقة تصنيف 94.6%</span></div>
            </div>
            <div style="font-size:12px;color:#64748B;display:flex;justify-content:space-between"><span>شريحة ٣ / ٥</span><span>منهجية العمل</span></div>
          </article>`
        },
        {
          name: '٤. النتائج والرسوم',
          html: `<article class="rbs-slide" style="background:#0F172A;padding:20px;justify-content:space-between">
            <div style="font-family:'Cairo',sans-serif;font-size:15.5px;font-weight:900;color:#34D399;border-bottom:1px solid #1E293B;padding-bottom:7px">٣. أبرز النتائج العملية ومقارنة الدقة</div>
            <div style="display:grid;grid-template-columns:1.1fr 1fr;gap:12px;align-items:center">
              <div style="font-size:12.5px;line-height:1.95;color:#E2E8F0">
                • دقة النموذج المقترح <b style="color:#34D399">94.6%</b>.<br>
                • تقليل زمن الفحص بنسبة <b style="color:#38BDF8">62%</b>.<br>
                • يعمل على حاسوب المختبر الاعتيادي.
              </div>
              <div style="background:#1E293B;border-radius:12px;padding:12px 8px">
                <div style="display:flex;align-items:flex-end;justify-content:space-around;height:105px">
                  <div style="text-align:center"><div style="font-size:11px;color:#94A3B8;margin-bottom:3px">76%</div><div style="width:24px;height:48px;background:#64748B;border-radius:5px 5px 0 0;margin:0 auto"></div><div style="font-size:11px;margin-top:4px">تقليدي</div></div>
                  <div style="text-align:center"><div style="font-size:11px;color:#38BDF8;margin-bottom:3px">87%</div><div style="width:24px;height:70px;background:#38BDF8;border-radius:5px 5px 0 0;margin:0 auto"></div><div style="font-size:11px;margin-top:4px">محسّن</div></div>
                  <div style="text-align:center"><div style="font-size:11px;color:#34D399;font-weight:800;margin-bottom:3px">94.6%</div><div style="width:24px;height:90px;background:#10B981;border-radius:5px 5px 0 0;margin:0 auto"></div><div style="font-size:11px;font-weight:800;color:#34D399;margin-top:4px">نموذجنا</div></div>
                </div>
              </div>
            </div>
            <div style="font-size:12px;color:#64748B;display:flex;justify-content:space-between"><span>شريحة ٤ / ٥</span><span>نتائج الاختبار</span></div>
          </article>`
        },
        {
          name: '٥. الختام',
          html: `<article class="rbs-slide" style="background:linear-gradient(145deg,#0B1325,#0F4C45);padding:26px;align-items:center;justify-content:center;text-align:center">
            <div style="width:52px;height:52px;border-radius:50%;border:2px solid #F0B429;display:grid;place-items:center;font-size:22px;font-weight:900;color:#F0B429;margin-bottom:10px">✓</div>
            <h2 style="font-family:'Cairo',sans-serif;font-size:23px;font-weight:900;color:#FFFFFF;margin:0">شكراً لحسن إصغائكم</h2>
            <p style="font-size:13px;color:#CBD5E1;margin:6px 0 14px">يسعدنا استقبال أسئلة وملاحظات اللجنة المحترمة</p>
            <div style="font-size:12px;color:#F7CE68;padding:5px 14px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(240,180,41,0.4)">علي حسن كريم · كلية الهندسة · ٢٠٢٦</div>
          </article>`
        }
      ]
    },
    {
      id: 'booklet',
      cat: 'booklet',
      shortTitle: 'ملزمة مدرّس',
      shortSub: '٥ صفحات · كيمياء الأول',
      typeLabel: 'ملزمة مدرّس · ٥ صفحات',
      accent: '#0F4C45',
      title: 'ملزمة كيمياء الأول متوسط',
      subtitle: 'إعداد الأستاذ يونس بحر الدليمي',
      highlights: 'من كتاب الوزارة فقط + بدون نشاطات + «الجواب: صفحة كذا» + اختبار سريع',
      thumbBg: 'linear-gradient(145deg,#0F4C45,#082E29)',
      thumbSub: 'طبعة 2026 · جاهزة للطباعة A4/A5',
      artBg: '#FAF6EE',
      artSvg: '<svg viewBox="0 0 100 125" width="100%" height="100%"><rect width="100" height="44" fill="#0F4C45"/><rect y="42" width="100" height="4" fill="#F0B429"/><rect x="18" y="16" width="64" height="7" rx="3.5" fill="#fff"/><rect x="28" y="28" width="44" height="4" rx="2" fill="#F0B429"/><rect x="12" y="56" width="76" height="16" rx="5" fill="#fff" stroke="#0F4C45" stroke-width="1.2"/><rect x="12" y="78" width="76" height="16" rx="5" fill="#fff" stroke="#E3DCCB"/><rect x="12" y="100" width="76" height="14" rx="5" fill="#E6F6F3"/></svg>',
      ctaLabel: 'صمّم ملزمة باسمك الآن ‹',
      ctaAction: 'new_booklet',
      pages: [
        {
          name: '١. الغلاف',
          html: `<article class="rbs-doc" style="border:2px solid #0F4C45">
            <div style="background:linear-gradient(145deg,#0F4C45,#072A26);color:#fff;padding:26px 18px;text-align:center;border-bottom:6px solid #F0B429">
              <div style="display:inline-block;background:#F0B429;color:#072A26;font-size:12px;font-weight:900;padding:4px 14px;border-radius:999px;margin-bottom:10px">وفق أحدث طبعة لكتاب الوزارة ٢٠٢٦</div>
              <h2 style="font-family:'Cairo',sans-serif;font-size:25px;font-weight:900;margin:0">ملزمة الكيمياء</h2>
              <div style="font-size:14.5px;color:#A7F3D0;font-weight:700;margin-top:6px">للصف الأول المتوسط — الفصل الأول</div>
            </div>
            <div style="padding:22px 20px;text-align:center;background:#F4FAF8">
              <div style="background:#FFFFFF;border:2px solid #0F4C45;border-radius:14px;padding:15px;margin-bottom:15px">
                <div style="font-size:12.5px;color:#64748B;font-weight:700">إعداد الأستاذ</div>
                <div style="font-family:'Cairo',sans-serif;font-size:21px;font-weight:900;color:#0F4C45;margin-top:4px">يونس بحر الدليمي</div>
              </div>
              <div style="display:flex;justify-content:center;gap:7px;flex-wrap:wrap;font-size:12px;font-weight:800;color:#0F4C45">
                <span style="background:#E6F6F3;padding:5px 11px;border-radius:999px">شرح مبسّط</span>
                <span style="background:#E6F6F3;padding:5px 11px;border-radius:999px">بدون نشاطات</span>
                <span style="background:#FEF3C7;color:#92400E;padding:5px 11px;border-radius:999px">أجوبة أسئلة الكتاب</span>
              </div>
            </div>
          </article>`
        },
        {
          name: '٢. الدرس الأول',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:2.5px solid #F0B429;color:#0F4C45;font-weight:800"><span>الأستاذ يونس بحر الدليمي</span><span>كيمياء الأول متوسط</span></div>
            <div style="background:#0F4C45;color:#fff;font-family:'Cairo',sans-serif;font-size:14px;font-weight:800;padding:7px 13px;border-radius:10px;margin-bottom:12px">الدرس الأول: المادة وحالاتها</div>
            <div style="background:#E6F6F3;border-right:4px solid #0F4C45;border-radius:10px;padding:10px 13px;margin-bottom:12px;font-size:13px;line-height:1.85">
              <b style="color:#0F4C45">تعريف المادة:</b> هي كل شيء له كتلة وله حجم، وتوجد في الطبيعة بثلاث حالات رئيسية: الصلبة، السائلة، والغازية.
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px">
              <tr style="background:#0F4C45;color:#fff"><th style="padding:6px">الحالة</th><th style="padding:6px">الشكل والحجم</th><th style="padding:6px">المسافات البينية</th></tr>
              <tr style="background:#F4FAF8"><td style="padding:6px;border:1px solid #CBD5E1;font-weight:700">الصلبة</td><td style="padding:6px;border:1px solid #CBD5E1">ثابتان</td><td style="padding:6px;border:1px solid #CBD5E1">صغيرة جداً</td></tr>
              <tr><td style="padding:6px;border:1px solid #CBD5E1;font-weight:700">السائلة</td><td style="padding:6px;border:1px solid #CBD5E1">حجم ثابت وشكل متغير</td><td style="padding:6px;border:1px solid #CBD5E1">أكبر من الصلبة</td></tr>
              <tr style="background:#F4FAF8"><td style="padding:6px;border:1px solid #CBD5E1;font-weight:700">الغازية</td><td style="padding:6px;border:1px solid #CBD5E1">متغيران</td><td style="padding:6px;border:1px solid #CBD5E1">كبيرة جداً</td></tr>
            </table>
            <div class="rbs-dftr"><span>إعداد الأستاذ يونس بحر الدليمي</span><span>٢</span></div>
          </article>`
        },
        {
          name: '٣. تعاليل وأمثلة',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:2.5px solid #F0B429;color:#0F4C45;font-weight:800"><span>الأستاذ يونس بحر الدليمي</span><span>الخواص الفيزيائية والكيميائية</span></div>
            <h2 class="rbs-dh2" style="color:#0F4C45;border-right:4px solid #F0B429">تعاليل وأمثلة من الكتاب</h2>
            <div style="display:grid;gap:10px;font-size:13px;line-height:1.85">
              <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:11px 13px"><b style="color:#92400E">علّل / لا تتغيّر المادة الصلبة بسهولة عند الضغط عليها؟</b><br>ج/ لأن المسافات البينية بين جزيئاتها صغيرة جداً وقوى التجاذب بينها كبيرة جداً.</div>
              <div style="background:#F4FAF8;border:1px solid #A7F3D0;border-radius:10px;padding:11px 13px"><b style="color:#0F4C45">مثال الكتاب (حساب الكثافة):</b><br>جسم صلب كتلته 12 g وحجمه 3 cm³، ما كثافته؟<div dir="ltr" style="text-align:center;font-weight:900;color:#0F4C45;margin-top:6px;font-size:14px">ρ = m / V = 12 / 3 = 4 g/cm³</div></div>
            </div>
            <div class="rbs-dftr"><span>إعداد الأستاذ يونس بحر الدليمي</span><span>٣</span></div>
          </article>`
        },
        {
          name: '٤. أجوبة أسئلة الكتاب',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:2.5px solid #F0B429;color:#0F4C45;font-weight:800"><span>الأستاذ يونس بحر الدليمي</span><span>مراجعة الدرس الأول</span></div>
            <h2 class="rbs-dh2" style="color:#0F4C45;border-right:4px solid #0F4C45">حل أسئلة مراجعة الدرس</h2>
            <div style="display:grid;gap:9px;font-size:13px;line-height:1.85">
              <div style="padding:10px 12px;border-radius:10px;border:1px solid #CBD5E1;background:#FFFFFF"><b>س١ / صنّف المواد الصلبة والسائلة والغازية نسبةً إلى الشكل والحجم؟</b><br><span style="color:#0F4C45;font-weight:900">الجواب: صفحة ٢ (جدول حالات المادة).</span></div>
              <div style="padding:10px 12px;border-radius:10px;border:1px solid #CBD5E1;background:#F4FAF8"><b>س٢ / ماذا نعني بالمادة؟</b><br><span style="color:#0F4C45;font-weight:900">الجواب: صفحة ٢ (تعريف المادة).</span></div>
              <div style="padding:10px 12px;border-radius:10px;border:1px solid #CBD5E1;background:#FFFFFF"><b>س٣ / ما الفرق بين التغيّر الفيزيائي والكيميائي؟</b><br><span style="color:#0F4C45;font-weight:900">الجواب: صفحة ٣ (مقارنة التغيّرات).</span></div>
            </div>
            <div class="rbs-dftr"><span>إعداد الأستاذ يونس بحر الدليمي</span><span>٤</span></div>
          </article>`
        },
        {
          name: '٥. اختبار سريع',
          html: `<article class="rbs-doc" style="padding:20px 18px">
            <div class="rbs-dhdr" style="border-bottom:2.5px solid #F0B429;color:#0F4C45;font-weight:800"><span>الأستاذ يونس بحر الدليمي</span><span>اختبار الفصل الأول (20 درجة)</span></div>
            <div style="font-size:13px;line-height:1.95;display:grid;gap:8px">
              <div><b>س١ (١٠ درجات):</b> عرّف كلاً من: المادة، الكثافة، التغيّر الكيميائي.</div>
              <div><b>س٢ (٥ درجات):</b> قارن بين حركة الجزيئات في الحالة الصلبة والحالة الغازية.</div>
              <div><b>س٣ (٥ درجات):</b> احسب كثافة قطعة معدنية كتلتها 24 g وحجمها 6 cm³.</div>
            </div>
            <div style="margin-top:14px;background:#E6F6F3;border-radius:10px;padding:10px 13px;font-size:12.5px;color:#0F4C45"><b>متوفرة بكل التصاميم الـ ١٢:</b> ملوّن أو أبيض وأسود للطباعة الاقتصادية، مقاس A4 أو A5.</div>
            <div class="rbs-dftr"><span>إعداد الأستاذ يونس بحر الدليمي</span><span>٥</span></div>
          </article>`
        }
      ]
    },
    {
      id: 'grad_kit',
      cat: 'grad',
      shortTitle: 'كارت حفلة + CV',
      shortSub: '٤ تصاميم تخرج كاملة',
      typeLabel: 'باقة التخرج · ٤ تصاميم',
      accent: '#B45309',
      title: 'استوديو التخرج (كارت + CV + A0)',
      subtitle: 'كارت ظرف مستطيل + كارت بناتي + سيرة ذاتية + بوستر علمي A0',
      highlights: 'جاهز للطباعة الفورية + أحجام الظرف والستوري + 10 قوالب CV',
      thumbBg: 'linear-gradient(145deg,#171922,#3B2F12)',
      thumbSub: 'حفلات التخرج والمناقشات والوظائف',
      artBg: 'linear-gradient(155deg,#171922,#090B10)',
      artSvg: '<svg viewBox="0 0 100 125" width="100%" height="100%"><path d="M14 112V46A36 36 0 0 1 86 46V112Z" fill="#1F2433" stroke="#F2CA6B" stroke-width="2.2"/><circle cx="50" cy="40" r="11" fill="#F2CA6B" opacity=".9"/><rect x="24" y="60" width="52" height="6" rx="3" fill="#fff"/><rect x="30" y="71" width="40" height="4" rx="2" fill="#F2CA6B"/><rect x="22" y="84" width="56" height="18" rx="5" fill="#fff" opacity=".12"/></svg>',
      ctaLabel: 'افتح استوديو التخرج الآن ‹',
      ctaAction: 'open_grad',
      pages: [
        {
          name: '١. كارت ظرف (أسود وذهبي)',
          html: `<article class="rbs-slide" style="background:linear-gradient(145deg,#141720,#090B10);padding:16px;justify-content:center;align-items:center;border:2px solid #F2CA6B">
            <div style="width:100%;border:1.5px solid rgba(242,202,107,0.6);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:22px 16px">
              <div style="font-size:12px;color:#F2CA6B;font-weight:800">دعوة خاصة لحضور حفلة التخرج · مقاس الظرف (18×10 سم)</div>
              <div style="font-family:'Cairo',sans-serif;font-size:22px;font-weight:900;color:#FFFFFF;margin:10px 0 4px">نور الهدى محمد العاني</div>
              <div style="font-size:13px;color:#CBD5E1;margin-bottom:14px">جامعة بغداد · كلية العلوم · دفعة ٢٠٢٦</div>
              <div style="background:rgba(242,202,107,0.12);border:1px solid rgba(242,202,107,0.5);border-radius:10px;padding:7px 16px;font-size:12.5px;color:#FEF3C7;font-weight:700">الخميس ٤:٠٠ عصراً · قاعة الاحتفالات الكبرى</div>
            </div>
          </article>`
        },
        {
          name: '٢. كارت بناتي (لؤلؤي)',
          html: `<article class="rbs-slide" style="background:linear-gradient(145deg,#FFF7FA,#FCE7F0);color:#5E1D38;padding:16px;justify-content:center;align-items:center;border:2px solid #D9789B">
            <div style="width:100%;border:1.5px solid #D9789B;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:22px 16px;background:rgba(255,255,255,0.78)">
              <div style="font-size:12px;color:#A84468;font-weight:800">فرحة التخرج تكتمل بوجودكم · مقاس الظرف</div>
              <div style="font-family:'Cairo',sans-serif;font-size:22px;font-weight:900;color:#6E2340;margin:8px 0 4px">مريم حيدر الدليمي</div>
              <div style="font-size:13px;color:#9B355B;margin-bottom:12px">كلية الصيدلة · خريجة دفعة ٢٠٢٦</div>
              <div style="background:#A84468;color:#FFFFFF;border-radius:999px;padding:7px 18px;font-size:12px;font-weight:800">السبت ٥:٠٠ عصراً · حدائق الكلية</div>
            </div>
          </article>`
        },
        {
          name: '٣. سيرة ذاتية CV',
          html: `<article class="rbs-doc" style="display:grid;grid-template-columns:132px 1fr;min-height:340px">
            <div style="background:#16223F;color:#FFFFFF;padding:18px 11px;display:flex;flex-direction:column;gap:11px">
              <div style="text-align:center">
                <div style="width:50px;height:50px;border-radius:50%;border:2.5px solid #F0B429;margin:0 auto 7px;display:grid;place-items:center;font-weight:900;color:#F0B429;font-size:20px">ع</div>
                <div style="font-family:'Cairo',sans-serif;font-size:13.5px;font-weight:900">علي حسن كريم</div>
                <div style="font-size:11.5px;color:#F7CE68;margin-top:2px">مهندس برمجيات</div>
              </div>
              <div style="font-size:11.5px;line-height:1.8;border-top:1px solid rgba(255,255,255,0.14);padding-top:9px"><b style="color:#F7CE68;display:block;margin-bottom:3px">المهارات</b>• Python &amp; JS<br>• تصميم الويب<br>• قواعد SQL<br>• تحليل البيانات</div>
              <div style="font-size:11.5px;line-height:1.8;border-top:1px solid rgba(255,255,255,0.14);padding-top:9px"><b style="color:#F7CE68;display:block;margin-bottom:3px">اللغات</b>• العربية<br>• الإنكليزية</div>
            </div>
            <div style="padding:18px 16px;font-size:12.5px;line-height:1.8;color:#1E293B">
              <div style="font-family:'Cairo',sans-serif;font-size:14px;font-weight:900;color:#16223F;border-bottom:2px solid #108A78;padding-bottom:3px;margin-bottom:7px">النبذة التعريفية</div>
              <p style="margin:0 0 11px">خريج هندسة حاسوب شغوف ببناء أنظمة الويب وتطبيقات الموبايل الحديثة ومشاريع الذكاء الاصطناعي.</p>
              <div style="font-family:'Cairo',sans-serif;font-size:14px;font-weight:900;color:#16223F;border-bottom:2px solid #108A78;padding-bottom:3px;margin-bottom:7px">التحصيل الدراسي</div>
              <p style="margin:0 0 11px"><b>بكالوريوس هندسة الحاسوب</b> — جامعة بغداد (2022 – 2026)<br>مشروع التخرج: تشخيص الصور الطبية بالذكاء الاصطناعي (امتياز).</p>
              <div style="font-family:'Cairo',sans-serif;font-size:14px;font-weight:900;color:#16223F;border-bottom:2px solid #108A78;padding-bottom:3px;margin-bottom:7px">الخبرات والدورات</div>
              <div>• تدريب صيفي بتطوير الويب (٢٠٢٥).<br>• شهادة تحليل البيانات المتقدم.</div>
            </div>
          </article>`
        },
        {
          name: '٤. بوستر علمي A0',
          html: `<article class="rbs-doc" style="border:2px solid #16223F">
            <div style="background:linear-gradient(135deg,#16223F,#0F4C45);color:#fff;padding:15px 16px;text-align:center;border-bottom:4px solid #F0B429">
              <div style="font-size:11.5px;color:#F7CE68;font-weight:800">بوستر علمي لمشروع التخرج · مقاس A0 للطباعة</div>
              <div style="font-family:'Cairo',sans-serif;font-size:16px;font-weight:900;margin-top:4px">نظام ذكي لمراقبة جودة المياه باستخدام إنترنت الأشياء</div>
              <div style="font-size:12px;opacity:.9;margin-top:3px">إعداد: أحمد صالح، زينب كريم · إشراف: أ.د. حيدر عبد الله</div>
            </div>
            <div style="padding:13px;display:grid;grid-template-columns:1fr 1fr;gap:9px;font-size:12px;line-height:1.75;background:#F8FAFC">
              <div style="background:#fff;border:1px solid #CBD5E1;border-radius:10px;padding:10px"><b style="color:#16223F;display:block;margin-bottom:3px">١. المقدمة والأهداف</b>حساس منخفض الكلفة يقيس الحموضة والعكارة لحظياً ويرسل تنبيهات للموبايل.</div>
              <div style="background:#fff;border:1px solid #CBD5E1;border-radius:10px;padding:10px"><b style="color:#0F4C45;display:block;margin-bottom:3px">٢. المنهجية والأجهزة</b>متحكم ESP32 مع حساسات pH وTDS ولوحة تحكم سحابية.</div>
              <div style="background:#fff;border:1px solid #CBD5E1;border-radius:10px;padding:10px"><b style="color:#B45309;display:block;margin-bottom:3px">٣. أبرز النتائج</b>دقة قراءة 97.4% مقارنةً بأجهزة المختبر وبكلفة أقل بـ 70%.</div>
              <div style="background:#fff;border:1px solid #CBD5E1;border-radius:10px;padding:10px"><b style="color:#16223F;display:block;margin-bottom:3px">٤. الاستنتاجات</b>جاهز للتطبيق في مشاريع تصفية المياه والزراعة الذكية.</div>
            </div>
          </article>`
        }
      ]
    }
  ];

  /* ==========================================================================
   * 2. FULL-SCREEN INTERACTIVE READER ENGINE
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
      .rbs-back{border:0;background:rgba(255,255,255,.15);color:#fff;border-radius:10px;padding:7px 12px;font-family:'Cairo',sans-serif;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap}
      .rbs-tb{background:var(--card,#fff);border-bottom:1px solid var(--line,#E2E8F0);padding:8px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0}
      .rbs-strip{background:var(--card,#fff);border-bottom:1px solid var(--line,#E2E8F0);padding:8px 14px;display:flex;align-items:center;gap:7px;overflow-x:auto;scrollbar-width:none;flex-shrink:0}
      .rbs-strip::-webkit-scrollbar{display:none}
      .rbs-canvas{flex:1;overflow:auto;padding:16px 14px 36px;-webkit-overflow-scrolling:touch}
      .rbs-zw{transform-origin:top center;transition:transform .15s ease;margin:0 auto}
      .rbs-bot{background:var(--card,#fff);border-top:1px solid var(--line,#E2E8F0);padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0}
      .rbs-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;border-radius:10px;font-family:'Cairo',sans-serif;font-size:12px;font-weight:700;padding:6px 11px;border:1px solid var(--line,#CBD5E1);background:var(--card,#fff);color:var(--ink,#0F172A);cursor:pointer;white-space:nowrap}
      .rbs-btn.on{background:#16223F;color:#fff;border-color:#16223F}
      .rbs-btn.acc{background:#F0B429;color:#0F172A;border-color:#F0B429;font-weight:800}
      .rbs-btn:disabled{opacity:.4;cursor:not-allowed}
      .rbs-chip{flex:none;font-family:'Cairo',sans-serif;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;border:1px solid var(--line,#CBD5E1);background:var(--paper,#F8FAFC);color:var(--ink,#0F172A);cursor:pointer}
      .rbs-chip.on{background:#108A78;color:#fff;border-color:#108A78}
      .rbs-doc{background:#fff;color:#0F172A;border-radius:14px;box-shadow:0 14px 36px -12px rgba(2,6,23,.24),0 0 0 1px rgba(15,23,42,.08);overflow:hidden;width:100%;max-width:560px;margin:0 auto;user-select:text;-webkit-user-select:text}
      .rbs-slide{background:#0B1325;color:#F8FAFC;border-radius:14px;box-shadow:0 16px 40px -12px rgba(2,6,23,.42),0 0 0 1px rgba(240,180,41,.35);overflow:hidden;width:100%;max-width:620px;margin:0 auto;min-height:240px;display:flex;flex-direction:column;gap:12px}
      .rbs-dhdr{display:flex;justify-content:space-between;align-items:center;font-size:12px;padding-bottom:6px;margin-bottom:11px;gap:8px}
      .rbs-dh2{font-family:'Cairo',sans-serif;font-size:15px;font-weight:800;margin:0 0 8px;padding-right:10px;line-height:1.45}
      .rbs-dp{font-size:13px;line-height:1.88;margin:0 0 10px;text-align:justify;color:#1E293B}
      .rbs-dftr{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:7px;margin-top:14px}

      /* Support Modal */
      .sup-ovl{position:fixed;inset:0;z-index:210;background:rgba(9,14,28,.64);backdrop-filter:blur(6px);display:none;align-items:flex-end;justify-content:center;padding:0;direction:rtl;font-family:'Tajawal',system-ui,sans-serif}
      .sup-ovl.open{display:flex}
      @media(min-width:640px){.sup-ovl{align-items:center;padding:16px}}
      .sup-box{width:100%;max-width:500px;max-height:90vh;overflow-y:auto;background:var(--card,#fff);color:var(--ink,#0F172A);border-radius:24px 24px 0 0;padding:16px 18px 22px;box-shadow:0 -12px 40px rgba(0,0,0,.35)}
      @media(min-width:640px){.sup-box{border-radius:24px}}
      .sup-bar{width:40px;height:4px;border-radius:999px;background:var(--line,#CBD5E1);margin:0 auto 12px}
      .sup-guar{background:linear-gradient(135deg,#E6F6F3,#F0FDF9);border:1.5px solid #99E2D4;color:#0A4D43;border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.7;margin:10px 0 14px}
      [data-theme="dark"] .sup-guar{background:rgba(16,138,120,.16);border-color:rgba(29,192,167,.4);color:#CCFBF1}
      .sup-card{border:1.5px solid var(--line,#E2E8F0);border-radius:14px;padding:12px 14px;margin-bottom:10px;background:var(--paper,#FAF6EE)}
      .sup-card h4{font-family:'Cairo',sans-serif;font-size:14.5px;margin:0 0 4px;color:var(--navy,#16223F)}
      [data-theme="dark"] .sup-card h4{color:#F8FAFC}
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
        <div id="rbsCnt" style="font-size:12px;font-weight:800;padding:4px 9px;border-radius:8px;background:rgba(16,138,120,.35);color:#A7F3D0;white-space:nowrap"></div>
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
        <button class="rbs-btn acc" id="rbsCta" style="flex:1;max-width:240px"></button>
        <button class="rbs-btn on" id="rbsNext">التالي ←</button>
      </div>`;
    document.body.appendChild(el);

    el.querySelector('#rbSmpClose').onclick = closeReader;
    el.querySelector('#rbsMSingle').onclick = () => { viewMode = 'single'; renderReader(); };
    el.querySelector('#rbsMScroll').onclick = () => { viewMode = 'scroll'; renderReader(); };
    el.querySelector('#rbsZOut').onclick = () => { zoom = Math.max(0.75, +(zoom - 0.15).toFixed(2)); applyZoom(); };
    el.querySelector('#rbsZIn').onclick = () => { zoom = Math.min(1.6, +(zoom + 0.15).toFixed(2)); applyZoom(); };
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
    const wa = pay.contact_whatsapp ? String(pay.contact_whatsapp).replace(/\D/g, '') : '';
    const tg = pay.contact_telegram ? String(pay.contact_telegram).replace(/^@/, '').replace(/[^\w]/g, '') : '';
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
        <p>تكدر تغيّر التصميم من بين 42 قالباً، أو تطوّل وتعدّل أي فصل، أو تبدّل الصور بدون أي خصم إضافي من رصيدك.</p>
        <button class="rbs-btn on" id="supSelfEdit" style="width:100%;padding:9px">عدّل التصميم أو الفقرات الآن ‹</button>
      </div>` : ''}

      <div class="sup-card">
        <h4>${opts.canSelfEdit ? '٢.' : '١.'} تواصل مباشر برسالة جاهزة (واتساب / تيليجرام)</h4>
        <p>${wa || tg ? 'اضغط القناة المناسبة وراح تنفتح المحادثة برسالة جاهزة بيها اسم حسابك وعنوان الملف تلقائياً.' : 'حسابات واتساب وتيليجرام الرسمية قيد التفعيل حالياً — استخدم التبليغ المباشر بالأسفل وراح يوصلك ردّنا فوراً.'}</p>
        ${wa || tg ? `<div style="display:flex;gap:8px;flex-wrap:wrap">
          ${wa ? `<a id="supWaBtn" class="rbs-btn on" style="flex:1;background:#128C7E;border-color:#128C7E;text-decoration:none" target="_blank" rel="noopener">واتساب الدعم</a>` : ''}
          ${tg ? `<a id="supTgBtn" class="rbs-btn on" style="flex:1;background:#229ED9;border-color:#229ED9;text-decoration:none" target="_blank" rel="noopener">تيليجرام الدعم</a>` : ''}
        </div>` : ''}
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
