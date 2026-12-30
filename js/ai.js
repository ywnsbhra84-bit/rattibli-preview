/* رتّبلي — everything that asks Claude: sources, outline, sections, diagrams, edits, checks. */
(function () {
  'use strict';
  let sample = null, limits = null;

  async function init() {
    try { sample = await window.claude?.use?.('sample'); } catch (e) { sample = null; }
    if (sample) { try { limits = await sample.limits(); } catch (e) { limits = null; } }
    return !!sample;
  }
  const canSearch = () => !!(limits && limits.webSearch);
  const canImages = () => !!(limits && limits.images);
  const maxImages = () => (limits && limits.images ? limits.images.maxCount : 0);

  const ERR = {
    not_granted: 'لازم تدخل بحسابك أول شي.',
    sampling_disabled: 'الكتابة مو متاحة بهالحساب حالياً.',
    rate_limited: 'وصلت حد الاستخدام أو الطلبات كثيرة. انتظر شوية وجرّب مرة ثانية.',
    session_expired: 'لازم تسجّل دخول من جديد.',
    refused: 'الطلب انرفض. غيّر الصياغة وجرّب.',
    empty_completion: 'ما طلع جواب. جرّب مرة ثانية.',
    invalid_json: 'الجواب طلع ناقص أو مو مرتب. جرّب مرة ثانية.',
    prompt_too_large: 'المادة كبيرة كلش. قصّر نص مادة الطالب وجرّب.',
    cancelled: 'توقف.',
    upstream_error: 'صار خلل مؤقت بالاتصال. جرّب مرة ثانية.',
    web_search_unavailable: 'البحث بالإنترنت مو متاح هسه، فالمصادر راح تطلع بدون توثيق.',
  };
  const errText = (e) => (e && ERR[e.code]) || (e && e.message) || 'صار خطأ غير معروف.';

  function parseJSON(text) {
    if (window.RB && RB.parseJSON) return RB.parseJSON(text);
    const t = String(text || '').trim();
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const cands = [];
    if (fence) cands.push(fence[1]);
    cands.push(t);
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) cands.push(t.slice(a, b + 1));
    for (const c of cands) { try { return JSON.parse(c); } catch (e) { /* next */ } }
    const err = { code: 'invalid_json', message: 'no json' };
    throw err;
  }

  async function ask(prompt, o = {}) {
    if (!sample) throw { code: 'not_granted', message: 'no sample' };
    const opt = { modelTier: o.tier || 'default', cache: o.cache === undefined ? false : o.cache };
    if (o.signal) opt.signal = o.signal;
    if (o.onText) opt.onText = o.onText;
    if (o.search && canSearch()) opt.webSearch = true;
    if (o.images && o.images.length && canImages()) opt.images = o.images;
    if (o.json && !opt.webSearch) {
      return await sample.json(prompt, opt);
    }
    const r = await sample(prompt, opt);
    if (o.json) { let val; try { val = window.RB && RB.shape ? RB.shape(parseJSON(r.text), prompt) : parseJSON(r.text); } catch (e) { const r2 = await sample(prompt + '\n\nIMPORTANT: reply with ONLY one complete, valid JSON value inside a ```json fence.', Object.assign({}, opt, { alt: true })); val = parseJSON(r2.text); if (window.RB && RB.shape) val = RB.shape(val, prompt); r.sources = [...(r.sources || []), ...(r2.sources || [])]; } return { value: val, sources: r.sources || [], truncated: r.truncated }; }
    return r;
  }

  /* ---------- shared context ---------- */
  const LANG = (rep) => (rep.lang === 'en'
    ? 'English (formal academic English)'
    : 'Arabic (Modern Standard Arabic, formal academic style, correct hamzas, ta marbuta and punctuation; no colloquial Iraqi words)');

  function header(rep) {
    const m = rep.meta || {};
    return [
      `Report title: ${rep.title}`,
      m.kind ? `Type of work: ${m.kind}` : '',
      m.course ? `Course: ${m.course}` : '',
      [m.department, m.college, m.university].filter(Boolean).length ? `Department/College/University: ${[m.department, m.college, m.university].filter(Boolean).join(' / ')}` : '',
      m.stage ? `Student level/stage: ${m.stage}` : '',
      `Report language: ${LANG(rep)}`,
      `Target length: about ${rep.pages} A4 pages of body text (the cover, table of contents and reference list come on top of that).`,
      isTech(rep) ? 'This is an ENGINEERING / SCIENCE report: it must include the key equations of the topic and worked numerical examples, all exactly correct.' : '',
    ].filter(Boolean).join('\n');
  }

  // engineering / science report? (his choice, or guessed from the course and title)
  const TECH_RX = /هندس|فيزي|رياضي|كهرب|ميكانيك|مدني|معماري|إنشائ|انشائ|حراري|ثرموداي|ديناميك|ستاتيك|استاتيك|سكون|دوائر|إلكترون|الكترون|اتصالات|حاسب|كيمياء فيزيائية|ميكانيكا|موائع|مقاومة المواد|خرسان|نفط|engineer|physic|math|calculus|statics|dynamics|circuit|electr|mechanic|thermo|fluid|structur|civil|signal|control/i;
  function isTech(rep) {
    if (rep.doc === 'booklet') return !!(rep.bx && rep.bx.sci);
    if (rep.tech === true || rep.tech === 'on') return true;
    if (rep.tech === false || rep.tech === 'off') return false;
    const m = rep.meta || {};
    return TECH_RX.test([rep.title, m.course, m.department, m.college].join(' '));
  }
  const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n) + '\n[...]' : s; };

  function sourcesBlock(rep) {
    return (rep.sources || []).map((s) => `${s.id}: ${s.apa}${s.use ? ' — supports: ' + s.use : ''}`).join('\n') || '(none)';
  }

  /* ---------- 1. sources ---------- */
  async function findSources(rep, o) {
    const n = Math.max(5, Math.min(14, Math.round(rep.pages * 0.8) + 3));
    const prompt = `You are a careful academic librarian helping prepare a university report.
${header(rep)}
${rep.notes ? 'Extra notes from the writer: ' + clip(rep.notes, 800) : ''}
Student's notes (excerpt, may be empty):
"""${clip(rep.materialText, 1200)}"""
References the student wants used (may be empty):
"""${clip(rep.studentRefs, 3000)}"""

Task: use web search to find about ${n} REAL, reputable sources for this report. This is a university report, so in this order of preference: university textbooks and academic books, peer-reviewed journal articles (prefer ones with a DOI), official reports (ministries, UN, WHO, World Bank, IEA ...), university or scientific society pages. Do NOT use Wikipedia, blogs, forums, content farms or news summaries when a textbook, paper or official source covers the point; use Wikipedia at most once and only if nothing better exists. For an Arabic or Iraqi topic also look for Arabic academic sources (for example the Iraqi Academic Scientific Journals site iasj.net) and Iraqi official sources.
Also look up every reference the student listed; include each one you can find, with its real details.
Strict rules:
- Include ONLY sources you actually saw in your search results in this session. Never invent or "reconstruct" a source, author, year, title, journal, DOI or URL.
- Copy authors, year, title and publisher exactly as the source shows them.
- Also give "foot": the full footnote form used in Arabic humanities and law research: المؤلف، عنوان الكتاب أو البحث، الناشر أو المجلة، مكان النشر، السنة (English sources: Author, Title, Publisher, Year).
- Write each reference in APA 7th edition ("apa") AND in IEEE style ("ieee", without the [n] number, e.g. A. B. Smith and C. Lee, "Title," Journal, vol. 3, no. 2, pp. 10–20, 2020), both in the language of the source itself.
- "intext" is the APA in-text form without parentheses, e.g. "Smith & Lee, 2020" or "وزارة التخطيط، 2023".
- "url" must be the exact page you found (https). "doi" only if shown.
Reply with ONLY a JSON object inside a \`\`\`json code fence, no other text:
{"sources":[{"apa":"...","ieee":"...","foot":"...","intext":"...","url":"https://...","doi":"","year":"2021","type":"article|book|report|web","lang":"ar|en","use":"one short line: what this source supports in the report","student":false}]}`;
    const r = await ask(prompt, { json: true, search: true, tier: 'default', signal: o && o.signal, onText: o && o.onText });
    const list = (r.value && r.value.sources) || (Array.isArray(r.value) ? r.value : []);
    return { list, found: r.sources || [] };
  }

  // Check one reference (student's or added by hand) against the web.
  async function checkSource(rep, s, o) {
    const prompt = `Use web search to check whether this reference really exists, and find its real details.
Reference: """${s.apa}"""${s.url ? '\nURL given: ' + s.url : ''}
Rules: only report what you actually see in search results. If you cannot find this exact work, say found=false. Never guess.
Reply with ONLY a JSON object in a \`\`\`json fence:
{"found":true,"apa":"corrected APA 7 reference","ieee":"the same reference in IEEE style without the [n] number","intext":"Author, Year","url":"https://...","doi":"","note":"what differed, if anything"}`;
    const r = await ask(prompt, { json: true, search: true, tier: 'default', signal: o && o.signal });
    return { v: r.value || {}, found: r.sources || [] };
  }

  /* ---------- 2. outline ---------- */
  async function outline(rep, photos, o) {
    const words = wordsBudget(rep);
    const figMax = Math.max(1, Math.round(rep.pages / (isTech(rep) ? 3 : 4)));
    const prompt = `Plan the outline of a university report.
${header(rep)}
Body text budget: about ${words} words in total across all sections (do not count the references list).
${rep.mode === 'thesis' && !rep.structure ? `This is a GRADUATION RESEARCH (بحث تخرج) in the usual Iraqi structure. Use exactly these chapters, in this order, with these subheadings (translate to English if the report is in English):
1. الفصل الأول: الإطار العام للبحث — subs: المقدمة | مشكلة البحث | أهمية البحث | أهداف البحث | فرضيات البحث | حدود البحث | تحديد المصطلحات
2. الفصل الثاني: الإطار النظري والدراسات السابقة — subs chosen for the topic, ending with الدراسات السابقة and التعقيب على الدراسات السابقة
3. الفصل الثالث: منهجية البحث وإجراءاته — subs: منهج البحث | مجتمع البحث وعينته | أداة البحث | الصدق والثبات | الوسائل الإحصائية
4. الفصل الرابع: عرض النتائج ومناقشتها
5. الفصل الخامس: الاستنتاجات والتوصيات والمقترحات — subs: الاستنتاجات | التوصيات | المقترحات
Chapters 3 and 4 must only describe the study the student really did (see the student's research data below).
` : ''}${rep.structure ? `The student asked for THIS structure/order. Follow it exactly: same sections, same order, same wording where possible:\n"""${clip(rep.structure, 2000)}"""` : 'No structure was given: use a standard academic structure for this kind of report (introduction, main sections, conclusion and recommendations).'}
${rep.notes ? 'Extra instructions: ' + clip(rep.notes, 1000) : ''}
Student's own material (use it to decide what to cover; it may be empty):
"""${clip(rep.materialText, 9000)}"""
${rep.mode === 'thesis' ? `The student's research data (sample, tool, results; may be empty):\n"""${clip(rep.thesisData, 4000)}"""` : ''}
Available sources:
${sourcesBlock(rep)}
${photos.length ? 'Photos the student uploaded for the report:\n' + photos.map((p) => `${p.id}: ${p.note || p.name}`).join('\n') : ''}

Rules:
- Every section gets a clear title in ${rep.lang === 'en' ? 'English' : 'Arabic'}, a brief (2-3 sentences: exactly what it covers, so sections do not repeat each other), 0-4 subheadings, and a word target of at least 150. Word targets must add up to about ${words}; the main sections get most of them, the introduction and conclusion about 10-15% each.
- Do NOT add a references section; it is added automatically.
${isTech(rep) ? `- Engineering/science report: for each main section set "equations" (how many key numbered equations it should present, 0-4) and "examples" (how many fully worked numerical examples, 0-2). The whole report should have about ${Math.max(1, Math.round(rep.pages / 3))} worked examples in the sections where they make sense (none in the introduction or conclusion). Worked examples take space: count about 120-180 words for each in that section's word target.` : ''}
- "sources": ids of the sources that fit this section.
- "photos": ids of uploaded photos that belong in this section (each photo at most once).
- "figure": write a one-line description of a diagram ONLY when the section explains something concrete that a picture really clarifies: a device or machine and its parts, a process or cycle, a structure, a classification tree, or a comparison${isTech(rep) ? ', or (engineering) a circuit, a free-body diagram, a beam with its supports and loads, a truss, a flow chart, a block diagram or a labelled graph' : ''}. Otherwise "". At most ${figMax} figures in the whole report, and none in the introduction or conclusion.
Reply with ONLY JSON:
{"sections":[{"title":"...","brief":"...","subs":["..."],"words":300,"sources":["S1"],"photos":[],"figure":""${isTech(rep) ? ',"equations":2,"examples":1' : ''}}]}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    return (v && v.sections) || [];
  }

  // words that fill the body pages (measured on real Arabic reports: ~200 words a page with headings)
  function wordsBudget(rep) {
    const perPage = rep.lang === 'en' ? 330 : 200;
    return Math.round(Math.max(1, rep.pages) * perPage * 0.92);
  }

  const MATH_RULES = `Mathematics (follow exactly):
- Worked problems: the statement alone must give everything needed to solve it (for a circuit: exactly how every source and resistor is connected, series or parallel, in which loop or branch, and the direction of each current); never refer to a figure for missing data. Each computing step's "tex" ends with the result, e.g. I_3 = I_1 + I_2 = 5 + 3 = 8\\,\\mathrm{A}, never with "= 0".
- Inline math inside any text: $...$ with LaTeX, e.g. $F = ma$, $\\sigma_{max}$, $25\\,\\mathrm{kN}$. Math is always written with Latin letters; never put Arabic words inside $...$. Units in math use \\mathrm{...} (SI symbols: N, kN, MPa, m/s^2, \\Omega, ...).
- Every symbol with an index is written as inline math everywhere, also in captions and lists: $R_1$, $I_2$, $V_{s}$; never plain "R1" and never Unicode subscripts like "I₂". Units are always written with their symbol (Ω, not "ohm"; ° not "deg" in text).
- Inline math is only for short symbols and values. A relation with "=" longer than a few symbols must not sit inside a sentence: put it in a step's "tex" or in an equation block.
- JSON escaping: every LaTeX backslash must be doubled in the JSON string ("\\\\frac{F}{A}" in the raw JSON, which reads \\frac{F}{A}).
- A key equation of the topic goes in its own block: {"t":"eq","id":"E1","tex":"\\\\sigma = \\\\frac{F}{A}","where":[{"tex":"\\\\sigma","d":"meaning in the report language","u":"Pa"},{"tex":"F","d":"...","u":"N"}]}. Use only standard, correct textbook forms; define every symbol in "where" with its SI unit ("u" plain text like "N", "m^2", "Pa", "" if none). Refer to it in the text as {{E1}} (the report prints its number).
- A worked example goes in ONE block of this exact form (numbers are checked by a calculator afterwards, so they must be right):
{"t":"prob","id":"P1","title":"short title","text":"the full problem statement, giving every number with its unit","given":[{"n":"F","tex":"F","v":12,"u":"kN","d":"applied force"},{"n":"A","tex":"A","v":400,"u":"mm^2","d":"cross-section area"}],"find":[{"n":"sigma","tex":"\\\\sigma","u":"MPa","d":"normal stress"}],"steps":[{"text":"explanation of this step","tex":"\\\\sigma = \\\\frac{F}{A} = \\\\frac{12\\\\times10^{3}}{400\\\\times10^{-6}} = 30\\\\times10^{6}\\\\,\\\\mathrm{Pa} = 30\\\\,\\\\mathrm{MPa}","calc":{"n":"sigma","expr":"F/A","v":30,"u":"MPa"}}],"note":"optional one-line remark on the result"}
  Layout rules for "prob": each step's "text" is ONE or two short sentences that say what is done, with no equations in it; the equation of that step goes in its "tex". A step that needs several equations (for example two KVL equations) is split into several steps, one equation each. "note" is one short sentence without equations; a check calculation is its own step instead.
  Rules for "prob": "n" names are plain ASCII identifiers (letters, digits, _). "given" lists every value used, including constants such as g = 9.81 m/s^2 (add "const":true to constants). Each step that computes a number has "calc": "expr" is a plain formula over earlier names (operators + - * / ^ and functions sqrt, sin, cos, tan, asin, acos, atan, ln, log10, exp, abs; angles are given with unit "deg" and used directly in sin(theta)); "v" is the result in unit "u". The calculator converts every unit to SI by itself, so NEVER put unit-conversion factors (1000, 60, 3.6, 1e6 ...) into "expr"; write the pure physical formula. The last number in "tex" must equal "v" in the same unit. Every name in "find" must be computed by a step. Work each number out carefully, keep 3-4 significant figures. The statement in "text" must contain every given number.`;
  /* ---------- 3. sections ---------- */
  function sectionPrompt(rep, idx, extra) {
    const sec = rep.outline[idx];
    const outlineTxt = rep.outline.filter((s) => s.kind !== 'refs').map((s, i) => `${i + 1}. ${s.title} — ${s.brief || ''}`).join('\n');
    const own = (sec.sources || []);
    const srcs = (rep.sources || []).map((s) => `${s.id}${own.includes(s.id) ? ' (suggested for this section)' : ''}: ${s.apa}${s.use ? ' — supports: ' + s.use : ''}`).join('\n') || '(none)';
    const photos = (sec.photos || []).map((pid) => (rep.photos || []).find((p) => p.id === pid)).filter(Boolean);
    const figLines = [];
    photos.forEach((p) => figLines.push(`- Uploaded photo ${p.id}: ${p.note || p.name}. Place it with {"t":"fig","ref":"${p.id}","caption":"..."} right after the paragraph that explains it.`));
    if (sec.figure) figLines.push(`- One diagram: "${sec.figure}". Place it with {"t":"fig","ref":"D","caption":"..."} right after the paragraph that explains it.`);
    const pos = idx === 0 ? 'This is the FIRST section (usually the introduction: background, importance of the topic, aims of the report).'
      : (idx === rep.outline.filter((s) => s.kind !== 'refs').length - 1 ? 'This is the LAST section (usually conclusion: main findings, then numbered recommendations).' : '');
    const tech = isTech(rep);
    const nEq = sec.equations || 0, nEx = sec.examples || 0;
    const earlier = [];
    rep.outline.forEach((o, j) => { if (j === idx || o.kind === 'refs') return; ((rep.sections[o.id] || {}).blocks || []).forEach((b) => { if (b.t === 'eq' && b.id) earlier.push(`${b.id}: ${b.tex} (section "${o.title}")`); }); });
    const earlierTxt = earlier.length ? `\nEquations already presented in other sections. Do NOT restate any of them; refer to them by writing {{id}} (for example {{${earlier[0].split(':')[0]}}}), and give your own new equation blocks ids that are not in this list:\n${earlier.join('\n')}` : '';
    const mathRules = MATH_RULES;
    return `Write one section of a university report.
${header(rep)}
Whole outline (for context; write ONLY section ${idx + 1}):
${outlineTxt}

Section ${idx + 1}: ${sec.title}
What it must cover: ${sec.brief || ''}
${(sec.subs || []).length ? 'Subheadings to use, in order: ' + sec.subs.join(' | ') : ''}
Target length: about ${sec.words || 300} words (stay within ±10%).
${pos}
${rep.notes ? 'Extra instructions from the writer: ' + clip(rep.notes, 1000) : ''}

Student's own material. Use it first and keep its facts; do not contradict it:
"""${clip(rep.materialText, 14000)}"""

Sources you may cite:
${srcs}

Citation rules (very important):
- Cite ONLY the sources above, by writing the token [[S1]] (or [[S1,S3]]) at the end of the sentence it supports, before the full stop. Never write author names or years for a citation yourself.
- Do not invent statistics, dates, names, quotations or laws (worked examples use made-up but realistic data, which is fine). Use a number only if the student's material or a cited source gives it. General textbook knowledge needs no citation.
- NEVER mention modern people, local academics, or political/public figures unless they appear explicitly in the student's own material or the cited sources above.
- Scientific accuracy & Arabic editing: double-check every biological/chemical/physical classification (e.g., never misclassify a fungus such as Trichoderma as a bacterium, never confuse kingdoms or formulas) and ensure clean Arabic grammar, spelling, and conjunctions (e.g., «البكتيريا والفطريات» with «و», no garbled words).
- Cite a source only for what it actually covers.
${figLines.length ? 'Figures:\n' + figLines.join('\n') : 'No figures in this section.'}
${tech ? `${mathRules}${earlierTxt}
This section should present about ${nEq} key equation block(s) and ${nEx} worked example block(s)${nEq || nEx ? '' : ' (none, unless the student material asks for them)'}. A worked example may have its own diagram (circuit, free-body diagram, beam...): put {"t":"fig","ref":"D","idea":"exact description: every part, label, value and unit to show","caption":"..."} right before it.` : 'If a formula is really needed, write it inline as $...$ (LaTeX, backslashes doubled in JSON).'}
Never put line breaks, "- " bullets or numbered lines inside a paragraph: use separate "ul"/"ol" blocks for lists.
Quran and hadith: quote a Quran verse only if you are certain of its exact wording, written exactly as ﴿text of the verse﴾ [سورة البقرة: 255] (surah name and verse number). Quote a hadith only if you are certain of its exact wording and source, written as «text of the hadith» (رواه البخاري، رقم 1). Never paraphrase inside the brackets, never shorten a verse without "..." and never attribute something uncertain; they will be checked against the original texts.
${rep.mode === 'thesis' ? `This is a graduation research (بحث تخرج). NEVER invent study data: no sample sizes, survey or questionnaire numbers, percentages, means, test results, lab readings, interview quotes or statistics that are not in the student's research data below. Wherever such data is needed and missing, put a placeholder block {"t":"ph","text":"what the student must write here, in ${rep.lang === 'en' ? 'English' : 'Arabic'}"} instead of writing it. Hypotheses and aims may be proposed from the topic. Previous studies (الدراسات السابقة) only from the cited sources above, never invented.
The student's research data:
"""${clip(rep.thesisData, 6000)}"""` : ''}
Writing quality: clear, well-organised academic prose in ${LANG(rep)}; paragraphs of 50-120 words; logical flow; define key terms; give concrete examples; no filler, no repetition of other sections, no meta phrases like "In this section we will". Use a list or a small table only where it really helps. Do not repeat the section title.
${extra || ''}
Reply with ONLY JSON:
{"blocks":[${tech ? '{"t":"eq",...},{"t":"prob",...},' : ''}{"t":"h","text":"subheading"},{"t":"p","text":"paragraph, may use **bold** and [[S1]]"},{"t":"ul","items":["..."]},{"t":"ol","items":["..."]},{"t":"table","caption":"...","head":["..."],"rows":[["..."]]},{"t":"fig","ref":"D","caption":"..."}${rep.mode === 'thesis' ? ',{"t":"ph","text":"..."}' : ''}],"slide":["3 or 4 short bullet points (at most 14 words each, no LaTeX, no citation tokens) that sum up this section for a presentation slide, written in ${rep.lang === 'en' ? 'English' : 'Arabic'}"]}`;
  }

  async function writeSection(rep, idx, o) {
    const v = await ask(sectionPrompt(rep, idx), { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    let out = cleanSection(v);
    const wc = (x) => x.blocks.map((b) => b.text || (b.items || []).join(' ') || '').join(' ').split(/\s+/).filter(Boolean).length;
    const want = (rep.outline[idx] || {}).words || 0, got = wc(out);
    if (want >= 120 && got < want * 0.7) {
      try {
        const v2 = await ask(sectionPrompt(rep, idx, `\nIMPORTANT: a first draft of this section came out far too short (${got} words). Write the full target of about ${want} words: under every subheading give two or three developed paragraphs with explanation and concrete examples.`), { json: true, tier: 'complex', signal: o && o.signal });
        const o2 = cleanSection(v2); if (wc(o2) > got) out = o2;
      } catch (e) { if (e && e.code === 'cancelled') throw e; }
    }
    return out;
  }

  async function editSection(rep, idx, instruction, o) {
    const sec = rep.outline[idx];
    const cur = (rep.sections[sec.id] || {});
    const extra = `\nThe section ALREADY EXISTS. Here is the current version as JSON:\n${JSON.stringify({ blocks: cur.blocks || [], slide: cur.slide || [] }).slice(0, 60000)}\n\nApply this instruction from the writer and return the whole new version of the section (keep what the instruction does not touch, keep existing [[S..]] tokens and figure blocks unless told otherwise):\n"""${instruction}"""\nIf the instruction asks for a different length, the new target replaces the one above.`;
    const v = await ask(sectionPrompt(rep, idx, extra), { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    return cleanSection(v);
  }

  const FT = (x) => (window.MX ? window.MX.fixText(String(x == null ? '' : x)) : String(x == null ? '' : x));
  const FX = (x) => (window.MX ? window.MX.fixTex(x) : String(x == null ? '' : x));
  const NM = (x) => String(x == null ? '' : x).replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d)/, '_$1');
  function cleanProb(b) {
    return {
      t: 'prob', id: String(b.id || ''), title: FT(b.title), text: FT(b.text),
      given: (b.given || []).filter((g) => g && g.n != null).map((g) => ({ n: NM(g.n), tex: FX(g.tex || g.n), v: +g.v, u: String(g.u || ''), d: FT(g.d), const: !!g.const })),
      find: (b.find || []).filter((f) => f && f.n != null).map((f) => ({ n: NM(f.n), tex: FX(f.tex || f.n), u: String(f.u || ''), d: FT(f.d) })),
      steps: (b.steps || []).filter(Boolean).map((st) => ({ text: FT(st.text), tex: FX(st.tex), calc: st.calc && st.calc.expr ? { n: NM(st.calc.n), expr: String(st.calc.expr), v: +st.calc.v, u: String(st.calc.u || '') } : null })),
      note: FT(b.note), answer: FT(b.answer),
    };
  }
  function cleanSection(v) {
    const ok = ['h', 'p', 'ul', 'ol', 'table', 'fig', 'eq', 'prob', 'ph', 'box', 'terms', 'map', 'chem', 'qa', 'qs', 'def', 'cards', 'law', 'dl'];
    let en = 0, pn = 0;
    const blocks = ((v && v.blocks) || []).filter((b) => b && ok.includes(b.t)).map((b) => {
      if (b.t === 'h' || b.t === 'p' || b.t === 'ph') return { t: b.t, text: FT(b.text) };
      if (b.t === 'ul' || b.t === 'ol') return { t: b.t, items: (b.items || []).map(FT) };
      if (b.t === 'table') return { t: 'table', caption: FT(b.caption), head: (b.head || []).map(FT), rows: (b.rows || []).map((r) => (r || []).map(FT)) };
      if (b.t === 'eq') { en++; return { t: 'eq', id: String(b.id || 'E' + en), tex: FX(b.tex), where: (b.where || []).filter((w) => w && (w.tex || w.n)).map((w) => ({ tex: FX(w.tex || w.n), d: FT(w.d), u: String(w.u || '') })) }; }
      if (b.t === 'prob') { pn++; const p = cleanProb(b); if (!p.id) p.id = 'P' + pn; return p; }
      if (b.t === 'box') return { t: 'box', k: ['remember', 'know', 'note', 'warn'].includes(b.k) ? b.k : 'note', text: FT(b.text) };
      if (b.t === 'terms') return { t: 'terms', rows: (b.rows || []).filter((r) => Array.isArray(r) && r.length >= 2).map((r) => [FT(r[0]), FT(r[1])]).slice(0, 30) };
      if (b.t === 'map') return { t: 'map', root: FT(b.root), branches: (b.branches || []).slice(0, 5).map((x) => ({ t: FT(x && x.t), items: ((x && x.items) || []).map(FT).slice(0, 6) })).filter((x) => x.t) };
      if (b.t === 'chem') return { t: 'chem', lhs: String(b.lhs || '').trim(), rhs: String(b.rhs || '').trim(), cond: FT(b.cond) };
      if (b.t === 'qa' || b.t === 'qs') return { t: b.t, k: String(b.k || 'q'), title: FT(b.title), items: (b.items || []).map(cleanQ).filter((x) => x.q) };
      if (b.t === 'def') return { t: 'def', k: b.k === 'ex' ? 'ex' : 'def', q: FT(b.q), a: FT(b.a) };
      if (b.t === 'cards') return { t: 'cards', title: FT(b.title), items: (b.items || []).filter((x) => x && (x.h || x.text)).slice(0, 6).map((x) => ({ h: FT(x.h || x.t), text: FT(x.text) })) };
      if (b.t === 'law') return { t: 'law', items: (b.items || [b]).filter((x) => x && x.f).slice(0, 4).map((x) => ({ h: FT(x.h), f: FT(x.f), d: FT(x.d) })) };
      if (b.t === 'dl') return { t: 'dl', items: (b.items || []).filter((r) => Array.isArray(r) && r.length >= 2).map((r) => [FT(r[0]), FT(r[1])]).slice(0, 40) };
      return { t: 'fig', ref: String(b.ref || 'D'), caption: FT(b.caption), idea: String(b.idea || '') };
    }).filter((b) => (b.t === 'def' ? b.q && b.a : b.t === 'cards' ? b.items.length : b.t === 'law' ? b.items.length : b.t === 'dl' ? b.items.length : b.t === 'p' || b.t === 'h' || b.t === 'ph' || b.t === 'box' ? b.text.trim() : b.t === 'eq' ? b.tex.trim() : b.t === 'qa' || b.t === 'qs' ? b.items.length : b.t === 'chem' ? b.lhs && b.rhs : b.t === 'terms' ? b.rows.length : b.t === 'map' ? b.root && b.branches.length : true));
    return { blocks, slide: ((v && v.slide) || []).map(String).slice(0, 6) };
  }

  /* ---------- 4. diagrams ---------- */
  async function diagram(rep, idea, caption, o) {
    const ar = rep.lang !== 'en';
    const fixNote = o && o.fix ? `
A previous drawing had these problems, MUST FIX ALL OF THEM: ${o.fix}` : '';
    const prompt = `Draw a clear, publication-grade educational diagram as SVG code for ${rep.doc === 'booklet' ? 'a school study booklet (' + ((rep.meta || {}).stage || '') + ')' : 'a university report'}.
What it shows: ${idea}${fixNote}
${caption ? 'Caption: ' + caption : ''}
Labels language: ${ar ? 'Arabic' : 'English'}.
Rules:
- Root element: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 480">. Nothing outside it.
- Only basic shapes, paths, lines, text, <g>, <defs> with <marker> for arrows. No <script>, <image>, <foreignObject>, <style>, filters, external links or fonts.
- Flat colours only: #1E2A4A (navy), #14937F (teal), #F6B93B (yellow), #FAF6EE (cream), #5B6475 (grey), #FFFFFF. Light background rect covering 0,0,840,480.
- STRICT NON-OVERLAP & BOX SPACING (critical for trees, flowcharts, and classifications):
  * Every box (<rect>) MUST have at least 26px horizontal gap from neighbouring boxes and at least 44px vertical gap between rows. NEVER let two boxes touch or overlap!
  * For a 4-column row inside width 840, use exact box widths of 170px at x = 30, 232, 434, 636 (26px gap, 30px outer margin). For 3 columns, use width 220px at x = 40, 310, 580. For 2 columns, use width 320px at x = 60, 460.
  * NEVER place more than 4 boxes on one horizontal row. If there are 5-6 items, arrange them cleanly in 2 rows or a 2-column vertical layout.
  * Every <text> inside a box MUST be centered horizontally at x = rect_x + rect_width/2 and vertically at y = rect_y + rect_height/2 + 6, with short labels (1-3 words, max ~16 characters per line) and font-size 16-19 so text fits comfortably inside its box with at least 14px horizontal padding on each side! Never let text overflow or get clipped.
  * Connect parent and child boxes with crisp orthogonal (elbow) or straight lines starting at the bottom-center of the parent box and ending at the top-center of each child box; lines must NEVER pass through text.
- font-family="Tajawal, Arial, sans-serif", ${rep.doc === 'booklet' ? 'font-size 28-34 (it is printed small, beside the text), at most 6 labels' : 'font-size 16-21'}, every label fully inside the canvas (x between 30 and 810, y between 30 and 450).${ar ? ' Add direction="rtl" to Arabic text and use text-anchor="middle".' : ''}
- Accurate content: parts and arrows must be scientifically correct. Leave 30px margins.
- Do NOT write a title or caption inside the image; the caption is printed under it.
- Chemical formulas: write the digits as subscripts with <tspan baseline-shift="sub" font-size="70%">2</tspan>.
- Engineering conventions, when the subject is one of these: circuits use standard schematic symbols (resistor zigzag or IEC rectangle, battery long/short plates with + and -, capacitor two parallel plates, inductor coils, ground symbol, switch), straight orthogonal wires with dots at junctions, and each element labelled with its symbol and value with unit (R1 = 4 Ω); free-body diagrams draw the body as a simple box or dot with every force as a straight arrow starting at the body, in the correct direction and at the given angle, each labelled (W = mg, N, F = 100 N, 30°); beams show supports correctly (pin = triangle, roller = triangle on circles, fixed = hatched wall), loads as arrows (point) or rows of small arrows (distributed, with w = 5 kN/m), and dimension lines with arrows at both ends and lengths (2 m); trusses show joints with letters; graphs have labelled axes with units and ticks; flow charts use rounded rectangles for start/end, rectangles for steps, diamonds for decisions, arrows between them. Units in labels use Latin symbols (kN, m, Ω, °).
- Symbols with an index are drawn with a real subscript: R<tspan baseline-shift="sub" font-size="70%">1</tspan>, I<tspan baseline-shift="sub" font-size="70%">2</tspan>. Units are symbols (Ω, not "ohm").
- Values and labels must match the description exactly: every number shown must come from the description; do not invent extra values.
Reply with ONLY JSON: {"svg":"<svg ...>...</svg>"}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal });
    return String((v && v.svg) || '');
  }

  /* ---------- 4b. checking equations and worked examples (independent second solution) ---------- */
  async function verifySection(rep, idx, o) {
    const sec = rep.outline[idx];
    const blocks = ((rep.sections[sec.id] || {}).blocks || []);
    const eqs = blocks.filter((b) => b.t === 'eq').map((b) => ({ id: b.id, tex: b.tex, where: b.where }));
    const probs = blocks.filter((b) => b.t === 'prob').map((b) => ({ id: b.id, text: b.text, given: (b.given || []).map((g) => `${g.n} = ${g.v} ${g.u}${g.d ? ' (' + g.d + ')' : ''}`), find: (b.find || []).map((f) => `${f.n} in ${f.u}${f.d ? ' (' + f.d + ')' : ''}`) }));
    if (!eqs.length && !probs.length) return { eqs: [], probs: [] };
    const before = [];
    rep.outline.forEach((o, j) => { if (j >= idx || o.kind === 'refs') return; ((rep.sections[o.id] || {}).blocks || []).forEach((b) => { if (b.t === 'eq' && b.id) before.push({ id: b.id, tex: b.tex }); }); });
    const prompt = `You are a strict engineering professor checking a student's report section "${sec.title}" (report: ${rep.title}).
1) Equations (LaTeX). For each, decide if it is a correct, standard form for what the symbols mean, and if the units of the symbols are consistent. Ignore style. If it states the same law or relation as one of these equations from earlier sections (only the letters differ), give that earlier id in "same_as".
${JSON.stringify(eqs)}
Earlier equations: ${JSON.stringify(before)}
2) Worked problems. Solve each one YOURSELF from the statement and the given data only (do not trust any solution). Think step by step, then give the final value of each required quantity in the unit asked. If the statement is missing data, contradicts the given values, or the problem makes no physical sense, say so in "issue".
${JSON.stringify(probs)}
Reply with ONLY JSON:
{"eqs":[{"id":"E1","ok":true,"issue":"","same_as":""}],"probs":[{"id":"P1","answers":[{"n":"sigma","v":30,"u":"MPa"}],"issue":""}]}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal });
    return { eqs: (v && v.eqs) || [], probs: (v && v.probs) || [] };
  }
  async function fixProblem(rep, idx, b, problems, o) {
    const sec = rep.outline[idx];
    const prompt = `A worked example in the report "${rep.title}", section "${sec.title}", has mistakes. Fix it.
Language of the text fields: ${LANG(rep)}.
Current example (JSON):
${JSON.stringify(b)}
Problems found by a calculator check and by an independent solution:
${problems.map((x) => '- ' + x).join('\n')}
Redo the solution carefully from the statement and given data. Keep the same problem idea; you may correct the statement or the data so everything is consistent. Keep the same JSON form and rules: "n" names are ASCII identifiers; every value used (and constants) is in "given"; each computing step has "calc" {"n","expr","v","u"} where "expr" is a pure physical formula over earlier names with NO unit-conversion factors (the calculator converts units to SI itself; angles in "deg" are used directly in sin()); the last number in each step's "tex" equals its "v" in the same unit; every "find" name is computed; LaTeX backslashes doubled in JSON.
Reply with ONLY JSON: {"prob":{"t":"prob","id":"${b.id}","title":"...","text":"...","given":[...],"find":[...],"steps":[...],"note":""}}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal });
    return v && v.prob ? cleanProb(v.prob) : null;
  }
  async function fixEquation(rep, b, issue, o) {
    const prompt = `This equation from an engineering report is wrong or inconsistent: ${JSON.stringify({ tex: b.tex, where: b.where })}
Problem: ${issue}
Give the correct standard textbook form, with every symbol defined (meaning in ${rep.lang === 'en' ? 'English' : 'Arabic'}) and its SI unit. LaTeX backslashes doubled in JSON.
Reply with ONLY JSON: {"tex":"...","where":[{"tex":"...","d":"...","u":"..."}]}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal });
    return v && v.tex ? { tex: FX(v.tex), where: (v.where || []).map((w) => ({ tex: FX(w.tex || w.n), d: FT(w.d), u: String(w.u || '') })) } : null;
  }
  // look at the drawn picture and compare it with what it should show
  async function checkDiagram(rep, idea, png, o) {
    const prompt = `This picture is a diagram drawn for an ${isTech(rep) ? 'engineering/science' : ''} report. It should show: ${idea}
Check it like a strict teacher: are the parts, symbols, arrows and directions correct; are all labels, values and units right and readable; is any text cut off, overlapping or mirrored; is anything shown that is not in the description? Small style issues do not count.
Reply with ONLY JSON: {"ok":true,"errors":["..."]}`;
    const v = await ask(prompt, { images: [png], json: true, tier: 'default', signal: o && o.signal });
    return { ok: !!(v && v.ok) && !((v && v.errors) || []).length, errors: ((v && v.errors) || []).map(String) };
  }

  /* ---------- 5. reading student files ---------- */
  async function readImages(blobs, o) {
    const prompt = `These images are pages or photos of a student's notes or study material. Transcribe all the readable text exactly, in its original language, keeping headings, lists and the order of the pages. Do not add anything. If a page has a diagram, describe it in one line in square brackets. Reply with only the text.`;
    const r = await ask(prompt, { images: blobs, tier: 'default', signal: o && o.signal });
    return (window.RT && RT.arFix ? RT.arFix(r.text || '') : r.text || '');
  }

  async function describePhotos(blobs, o) {
    const prompt = `Describe each image in one short line (what it shows, useful as a figure caption in a report), in Arabic. Reply with only JSON: {"lines":["...","..."]} in the same order as the images.`;
    const v = await ask(prompt, { images: blobs, json: true, tier: 'default', signal: o && o.signal });
    return (v && v.lines) || [];
  }

  /* ---------- 6. quality check ---------- */
  /* ---------- reference style, front pages, slides ---------- */
  // turn APA references into IEEE without changing any detail
  async function toIEEE(list, o) {
    const prompt = `Rewrite each reference below in IEEE style (without the [n] number). Keep every detail exactly as given: authors, year, title, publisher, journal, volume, pages, URL. Do not add, guess or drop anything. Arabic references stay in Arabic with Arabic punctuation. For web pages use the IEEE form with "[Online]. Available:" and the URL.
${list.map((s) => `${s.id}: ${s.apa}${s.url && !String(s.apa).includes(s.url) ? ' URL: ' + s.url : ''}`).join('\n')}
Reply with ONLY JSON: {"refs":[{"id":"S1","ieee":"..."}]}`;
    const v = await ask(prompt, { json: true, tier: 'default', signal: o && o.signal });
    return (v && v.refs) || [];
  }
  async function toFoot(list, o) {
    const prompt = `Rewrite each reference below as a full footnote, the form used in Arabic humanities, sharia and law research: المؤلف، عنوان الكتاب أو البحث، الناشر أو المجلة، مكان النشر إن وجد، السنة. English sources in the usual English footnote form (Author, Title, Publisher, Year). Keep every detail exactly as given; do not add, guess or drop anything; no page numbers unless given. Web pages keep their URL.
${list.map((s) => `${s.id}: ${s.apa}${s.url && !String(s.apa).includes(s.url) ? ' URL: ' + s.url : ''}`).join('\n')}
Reply with ONLY JSON: {"refs":[{"id":"S1","foot":"..."}]}`;
    const v = await ask(prompt, { json: true, tier: 'default', signal: o && o.signal });
    return (v && v.refs) || [];
  }
  // Quran verses and hadith in a section, checked against the original texts on the web
  async function verifyQuotes(items, o) {
    const prompt = `Use web search to check each quotation below against the original text: Quran verses against the Quran text (quran.com, tanzil.net or a mushaf site) by surah and verse number; hadith against a hadith database (dorar.net, sunnah.com) by its stated collection.
${items.map((x, i) => `${i + 1}. [${x.kind}] ${x.text} ${x.ref}`).join('\n')}
For each: "ok" true only if you saw the exact wording at that reference in the search results; "exact" the exact original wording when you found it, else ""; "ref" the correct reference (surah and verse number, or collection and number) when you found it.
Reply with ONLY JSON in a \`\`\`json fence: {"items":[{"i":1,"ok":true,"exact":"...","ref":"..."}]}`;
    const r = await ask(prompt, { json: true, search: true, tier: 'default', signal: o && o.signal });
    return ((r.value && r.value.items) || []);
  }
  // what a professor's sample file asks for: order of parts, cover lines, extra pages
  async function readTemplate(rep, txt, o) {
    const prompt = `This is the text of a sample report or template that a university professor gave students to follow (cover page first). Work out what the student's report must look like.
"""${clip(txt, 12000)}"""
Reply with ONLY JSON:
{"structure":["the body sections in order, as titles; leave out the cover, contents and references"],"cover":["the cover lines in order, each a field name from: university, college, department, kind, title, course, student, stage, year, instructor, or else the literal text of a fixed line"],"extras":{"dedication":false,"thanks":false,"abstract":false,"lists":false},"cite":"apa|ieee|foot|unknown","lang":"ar|en","notes":"other rules the template states (length, numbering, what to write), one short line"}`;
    const v = await ask(prompt, { json: true, tier: 'default', signal: o && o.signal });
    return v || {};
  }
  /* ---------- booklets (ملازم) for teachers ---------- */
  const STAGES = ['الأول الابتدائي', 'الثاني الابتدائي', 'الثالث الابتدائي', 'الرابع الابتدائي', 'الخامس الابتدائي', 'السادس الابتدائي', 'الأول المتوسط', 'الثاني المتوسط', 'الثالث المتوسط', 'الرابع الإعدادي', 'الخامس الإعدادي', 'السادس الإعدادي'];
  const SCI_RX = /كيمياء|فيزياء|رياضيات|علوم|أحياء|احياء|chem|phys|math|science|biolog/i;
  const bkSci = (rep) => !!(rep.bx && rep.bx.sci);
  function bkHeader(rep) {
    const m = rep.meta || {};
    return [
      `This is a school study booklet (ملزمة) that an Iraqi teacher gives to students.`,
      `Subject: ${m.subject || ''}`, `Grade: ${m.stage || ''} (Iraqi school system)`, m.chapter ? `Chapter / unit: ${m.chapter}` : '',
      rep.title ? `Booklet title: ${rep.title}` : '',
      `Language of the booklet: ${rep.lang === 'en' ? 'English (simple, clear school English)' : 'Arabic (Modern Standard Arabic, simple and clear for school students, correct spelling and punctuation)'}`,
    ].filter(Boolean).join('\n');
  }
  // the teacher's own rules for every booklet (his past booklets): plain, tight, no padding
  const BK_RULES = `House rules for this teacher's booklets (his own past booklets look like this):
- Follow the ministry book's order of lessons, headings and terms exactly, but explain in your OWN simpler words. Never copy the book's paragraphs.
- Dense and ordered, no padding: almost no long paragraphs. Every idea is a short question and answer: definitions as {"t":"def","q":"ما المقصود بـ الذرة ؟","a":"هي **أصغر جزء** من المادة ..."} (q starts "ما المقصود بـ" for a definition, or "ما"، "كيف"، "لماذا" for other points), answers 1-3 sentences with the key words in **bold**.
- EVERY term the book defines in this lesson gets its own "def" block, in the book's order. No term is used before it is defined.
- Things that come in a group or are compared (parts, types, particles, properties) go in a "cards" block: one card each, with a short title and 2-4 short lines (separate lines with <br>). A classification has a "title" (the root of the tree).
- Laws and relations go in a "law" block (e.g. A = Z + N), with what each letter means in "d".
- NO activities: the book's activities (نشاط، النشاط الاستهلالي، تجربة، أنشطة) are left out completely: not their aims, materials, steps, tables, timings or questions.
- Nothing that is not in the book: no example, number, data, date, element or fact of your own. A worked example appears ONLY when the book itself solves one, with the book's own numbers, as {"t":"def","k":"ex","q":"the book's problem","a":"its solution step by step"}. If the book solves none, write none.
- Line breaks inside an answer: write \n between numbered steps, never HTML tags.
- Notes are one or two lines: "box" with k remember (تذكّر), know (معلومة إضافية), note (ملاحظة) or warn (انتبه). At most 2 per lesson.
- No "الفكرة الرئيسية" / "main idea" boxes, no ministry logo or header text, no motivational filler. Say each thing once.
- Scientific terms keep the book's exact wording; give the English term in brackets the first time for science subjects. Chemical symbols and formulas stay in Latin letters (Na, H2O), and ALL numbers are written with Latin digits (1, 2, 3), never ٣ or ٤.
- Charges and superscripts as plain text: p+ , e- , n0 , Na+ , Cl- (or $p^{+}$). Never leave an empty bracket.
- Correct Arabic spelling and grammar: hamzas (الأول، الإلكترون، أهمية، أصغر)، no stretched letters (ـــ)، complete sentences, the right pronoun (الذرة في حالتها، not حالتهم).
- Facts must be correct for the grade; never invent dates, numbers, names or book page numbers.`;
  // the words of a booklet part, for summaries, tests and exams made from it
  function bkDigest(b) {
    return b.map((x) => (x.t === 'def' ? `${x.q} ${x.a}` : x.t === 'cards' ? [x.title, ...(x.items || []).map((c) => `${c.h}: ${c.text}`)].join(' ') : x.t === 'law' ? (x.items || []).map((l) => `${l.f} ${l.d}`).join(' ') : x.t === 'p' || x.t === 'h' || x.t === 'box' ? x.text : '')).filter(Boolean).join(' ');
  }
  // last read before the page: spelling, hamzas, grammar and broken sentences, nothing else
  async function proofBk(rep, v, o) {
    if (rep.lang === 'en' || !v || !(v.blocks || []).length) return v;
    try {
      const prompt = `You are a careful Arabic proofreader for a school booklet (${(rep.meta || {}).subject || ''}, ${(rep.meta || {}).stage || ''}). Below is one part of it as JSON.
Fix ONLY: spelling (hamzas: الأول، الإلكترون، أهمية، أصغر، إذا), typos (مئحونة → مشحونة), grammar and agreement (الذرة في حالتها، not حالتهم), missing words that break a sentence (e.g. a question that lost its verb), broken or cut sentences, punctuation, stretched letters (ـــ). Write numbers with Latin digits. Charges as text (p+، e-), never empty brackets.
Do NOT change facts, terms, formulas, chemical symbols, the order, the block types, "page", "see", "lhs", "rhs", "svg", "idea" or any key. Do not add or remove blocks or questions.
JSON:
${JSON.stringify(v).slice(0, 60000)}
Reply with ONLY the corrected JSON in the same shape: {"blocks":[...]}`;
      const r = await ask(prompt, { json: true, tier: 'default', signal: o && o.signal });
      const c = cleanSection(r);
      // keep the proofread only when it kept the same pieces in the same order
      if (c.blocks.length === v.blocks.length && c.blocks.every((b, i) => b.t === v.blocks[i].t)) {
        c.blocks.forEach((b, i) => {
          const o0 = v.blocks[i];
          ['svg', 'asset', 'ref', 'idea', 'lhs', 'rhs', 'cond', 'k'].forEach((k) => { if (o0[k] !== undefined) b[k] = o0[k]; });
          if (Array.isArray(o0.items) && Array.isArray(b.items) && o0.items.length === b.items.length) b.items.forEach((x, j) => { const y = o0.items[j]; if (x && y && typeof x === 'object' && !Array.isArray(x)) { if (y.page !== undefined) x.page = y.page; if (y.see !== undefined) x.see = y.see; if (y.lvl !== undefined) x.lvl = y.lvl; } });
        });
        c.slide = v.slide;
        v = c;
      }
    } catch (e) { if (e && e.name === 'AbortError') throw e; }
    if (window.RT && RT.bkPrep) v.blocks = RT.bkPrep(v.blocks, false);
    if (window.RT && RT.bkStrip) v.blocks = RT.bkStrip(rep, v.blocks);
    return v;
  }
  function bkTicks(rep) { return Object.assign({ explain: true, figs: true, examples: true, bookQ: true, extraQ: true, past: false, summary: true, test: true }, rep.ticks || {}); }

  // read photos of the ministry book's pages, keeping the page numbers
  async function readBook(blobs, o) {
    const prompt = `These images are pages of an Iraqi school textbook (ministry book). Transcribe the readable text exactly, in its original language and order. At the start of each page write [صفحة N] with the page number printed on that page (or [صفحة ?] if none shows). Keep headings, questions, activities and their numbering. For each figure write one line in square brackets describing it. Do not add anything else. Reply with only the text.`;
    const r = await ask(prompt, { images: blobs, tier: 'default', signal: o && o.signal });
    return (window.RT && RT.arFix ? RT.arFix(r.text || '') : r.text || '');
  }
  // lessons of the chapter, in the book's order, with the book's own questions
  async function bookletPlan(rep, o) {
    const t = bkTicks(rep);
    const prompt = `${bkHeader(rep)}
The ministry book pages for this booklet (transcribed, may be empty):
"""${clip(rep.materialText, 30000)}"""
${rep.notes ? 'Teacher notes: ' + clip(rep.notes, 800) : ''}
Task: plan the booklet. List the lessons of these pages in the book's exact order with the book's own lesson titles (if the pages have no lessons, split the topic into 2-5 sensible lessons). The book's activities (نشاط استهلالي، نشاط، تجربة) are NOT lessons and are left out with their questions; a chapter's opening activity page is skipped. For each lesson:
- "brief": 2 sentences on what it covers;
- "subs": the book's own subheadings in order (0-8);
- "figure": one line describing ONE diagram that really helps (a labelled apparatus, a structure, a cycle, a classification), or "" (at most one per lesson${t.figs ? '' : '; the teacher does not want diagrams, so always ""'});
- "bookQ": the questions the book itself asks inside or after this lesson ("سؤال"، "فكّر"، "أسئلة الدرس"، "مراجعة الدرس"), copied exactly as printed, each with its book page number, but NOT the questions of an activity (نشاط); [] if none;
- "words": 250-700, by how much the lesson holds.
${t.past && rep.pastText ? 'Also the teacher uploaded past ministerial exam questions; they are used later.' : ''}
Reply with ONLY JSON: {"title":"booklet title from the chapter","lessons":[{"title":"...","brief":"...","subs":["..."],"figure":"","bookQ":[{"q":"...","page":"12"}],"words":400}]}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    return v || {};
  }
  function bkSchema(rep, kind) {
    const sci = bkSci(rep) || SCI_RX.test((rep.meta || {}).subject || '');
    const lv = rep.bx && rep.bx.levels;
    const qItem = `{"q":"question","a":"model answer, short and complete"${lv ? ',"lvl":1' : ''}${kind === 'lesson' ? ',"see":"exact subheading of this lesson where the answer is explained, or \\"\\""' : ''}}`;
    return `Block types you may use (JSON objects in "blocks", in reading order):
{"t":"h","text":"subheading (use the book's subheadings)"}
{"t":"p","text":"one or two sentences only when a def block does not fit; **bold** for key terms"}
{"t":"ul","items":["..."]} / {"t":"ol","items":["..."]}
{"t":"box","k":"remember|know|note|warn","text":"one or two lines: remember = تذكّر (key rule), know = معلومة إضافية (an interesting true fact), note = ملاحظة, warn = انتبه (a common mistake)"}
{"t":"table","caption":"...","head":["..."],"rows":[["..."]]}
{"t":"def","q":"ما المقصود بـ ... ؟","a":"short answer with **key words** in bold"}  (one per definition or key point; k:"ex" for a worked example)
{"t":"cards","title":"root of the tree, or \"\"","items":[{"h":"card title","text":"line 1<br>line 2"}]}  (2-4 cards side by side: parts, types, comparisons)
{"t":"law","items":[{"h":"name, or \"\"","f":"A = Z + N","d":"what the letters mean"}]}  (1-3 formulas or relations)
${sci ? `{"t":"chem","lhs":"2H2 + O2","rhs":"2H2O","cond":"optional condition above the arrow"}  (a chemical equation: plain formulas with digits, coefficients before formulas, states like (g) allowed; MUST be correctly balanced, it is checked by a program)
` : ''}{"t":"fig","ref":"D","idea":"exact description of a small labelled school diagram","caption":"short caption"}  (placed right after the def or paragraph it shows; it is printed small beside that text)
${kind !== 'test' ? `{"t":"qa","items":[${qItem.replace('{"q":"question"', '{"q":"question","page":"book page number as given, or \"\""')}]}  (the BOOK's own questions with their answers)
{"t":"qs","k":"why|def|mcq|fill|tf|q","title":"group title, e.g. علّل ما يأتي","items":[${qItem.replace('"a"', '"opts":["only for mcq"],"a"')}]}  (extra practice questions with model answers)` : `{"t":"qs","k":"why|def|mcq|fill|tf|q","title":"group title with its marks, e.g. س١/ علّل ما يأتي (١٠ درجات)","items":[{"q":"...","opts":["only for mcq"],"a":"model answer (printed only in the teacher's answer key)"${lv ? ',"lvl":1' : ''}}]}`}
${lv ? 'Each question has "lvl": 1 for every student, 2 for strong students (harder, thinking questions). About one third of the questions are level 2.' : ''}
${sci ? `Worked examples with numbers use the "prob" block below; equations use the "eq" block. School level: simple, clear steps.\n${MATH_RULES}` : 'If a formula is needed, write it inline as $...$ (LaTeX, backslashes doubled in JSON).'}`;
  }
  function lessonPrompt(rep, idx) {
    const sec = rep.outline[idx];
    const t = bkTicks(rep);
    const all = rep.outline.filter((s) => s.kind === 'lesson').map((s, i) => `${i + 1}. ${s.title}`).join('\n');
    const want = [
      t.explain ? 'the lesson in the house style above: the book\'s subheadings as "h" blocks, under each one "def" blocks for every definition and key point, "cards" for groups and comparisons, "law" for formulas, a comparison "table" where the book compares things, at most 2 short boxes' : 'only very short notes (the teacher did not tick the explanation)',
      t.figs && sec.figure ? `this one diagram: "${sec.figure}" as {"t":"fig","ref":"D",...} right after the paragraph it explains` : 'no diagrams',
      t.examples ? 'the book\'s own solved examples (مثال) as {"t":"def","k":"ex",...} with the book\'s numbers; none if the book has none' : '',
      t.bookQ && (sec.bookQ || []).length ? `the book's own questions, ALL of them, word for word, in one "qa" block at the end of the lesson, each with a correct model answer; when the answer is already explained in this lesson, still answer briefly and put that subheading in "see":\n${sec.bookQ.map((x) => `- ${x.q}${x.page ? ' (صفحة ' + x.page + ')' : ''}`).join('\n')}` : '',
      t.extraQ ? 'extra practice questions after the book questions: 2-4 "qs" groups of different kinds (علّل، عرّف، اختر الإجابة الصحيحة، املأ الفراغ، صح أو خطأ), 3-6 questions each, with model answers' : '',
    ].filter(Boolean).map((x) => '- ' + x).join('\n');
    return `${bkHeader(rep)}
Lessons of the booklet:
${all}
Write lesson: ${sec.title}
What it covers: ${sec.brief || ''}
${(sec.subs || []).length ? 'Book subheadings, in order: ' + sec.subs.join(' | ') : ''}
Length of the explanation: about ${sec.words || 400} words (questions not counted), all of it in short def/cards/law blocks.
The ministry book pages (follow their order and terms; do not copy their wording):
"""${clip(rep.materialText, 24000)}"""
${rep.notes ? 'Teacher notes: ' + clip(rep.notes, 800) : ''}
${BK_RULES}
Include:
${want}
${bkSchema(rep, 'lesson')}
Do not repeat the lesson title as a heading. Reply with ONLY JSON: {"blocks":[...]}`;
  }
  function chapterPrompt(rep, kind) {
    const lessons = rep.outline.filter((s) => s.kind === 'lesson');
    const digest = lessons.map((s) => {
      const b = ((rep.sections || {})[s.id] || {}).blocks || [];
      return `## ${s.title}\n${clip(bkDigest(b), 1500)}`;
    }).join('\n\n');
    const lv = rep.bx && rep.bx.levels;
    const task = {
      summary: `Write the chapter summary, once, with no heading that repeats the word ملخص: first {"t":"h","text":"${rep.lang === 'en' ? 'Key definitions' : 'تعاريف مهمة'}"} and one {"t":"dl","items":[["term","its definition in one line"]]} with every term the lessons defined; then {"t":"h","text":"${rep.lang === 'en' ? 'Points to remember' : 'نقاط مهمة'}"} and one {"t":"ol"} of 5-10 short points${lessons.length > 1 ? ' (group them by lesson with one "h" per lesson if that reads better)' : ''}; then one "cards" block that sums up the chapter. No new facts, nothing said twice.`,
      test: `Write the end-of-chapter test for students: 4-6 numbered question groups in the Iraqi exam style (س١/ … with marks, total 100 marks${rep.exam && rep.exam.marks ? ' or ' + rep.exam.marks : ''}), covering every lesson, mixing علّل، عرّف، اختر، املأ الفراغ، صح أو خطأ، and one solved-type question for science. Every question has its model answer in "a" (only the teacher's key prints it).${lv ? ' Mark harder questions lvl 2.' : ''}`,
      past: `These are past ministerial exam questions (وزاري) the teacher uploaded:\n"""${clip(rep.pastText, 12000)}"""\nKeep ONLY the questions that belong to this chapter's lessons, copied exactly, grouped by kind, each with its year in brackets if shown, and give each a correct model answer.`,
    }[kind];
    return `${bkHeader(rep)}
The booklet's lessons (excerpts):
${digest}
${BK_RULES}
Task: ${task}
${bkSchema(rep, kind === 'test' ? 'test' : 'chapter')}
Reply with ONLY JSON: {"blocks":[...]}`;
  }
  async function editLesson(rep, idx, instruction, o) {
    const sec = rep.outline[idx];
    const cur = (rep.sections[sec.id] || {});
    const base = sec.kind === 'lesson' ? lessonPrompt(rep, idx) : chapterPrompt(rep, sec.kind);
    const prompt = `${base}\nThis part ALREADY EXISTS. Current version as JSON:\n${JSON.stringify({ blocks: cur.blocks || [] }).slice(0, 60000)}\n\nApply this instruction from the teacher and return the whole new version (keep what the instruction does not touch, keep figure blocks unless told otherwise):\n"""${instruction}"""`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    return proofBk(rep, cleanSection(v), o);
  }
  async function writeLesson(rep, idx, o) {
    const sec = rep.outline[idx];
    const prompt = sec.kind === 'lesson' ? lessonPrompt(rep, idx) : chapterPrompt(rep, sec.kind);
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    return proofBk(rep, cleanSection(v), o);
  }
  // an exam paper or a worksheet, made from the booklet
  async function examPaper(rep, kind, cfg, o) {
    const lessons = rep.outline.filter((s) => s.kind === 'lesson');
    const pick = (cfg.lessons && cfg.lessons.length) ? lessons.filter((s) => cfg.lessons.includes(s.id)) : lessons;
    const digest = pick.map((s) => { const b = ((rep.sections || {})[s.id] || {}).blocks || []; return `## ${s.title}\n${clip(bkDigest(b), 1800)}`; }).join('\n\n');
    const lv = rep.bx && rep.bx.levels;
    const task = kind === 'exam'
      ? `Write a ${cfg.title || 'monthly exam'} paper in the usual Iraqi format: ${cfg.count || 5} questions numbered س١ to س${cfg.count || 5}, each with its marks so the total is ${cfg.marks || 100}; mix علّل، عرّف، اختر، املأ الفراغ، صح أو خطأ، and (science) one problem or equation to balance. Sub-items lettered أ، ب، ج. Time ${cfg.time || 'ساعة واحدة'}. Clear, fair, grade-appropriate.`
      : `Write a homework worksheet of 1-2 pages: 4-6 short activities (fill the blanks, match, choose, answer in a line, label a diagram described in words), ordered from easy to harder.${lv ? ' Mark harder items lvl 2.' : ''}`;
    const prompt = `${bkHeader(rep)}
Content it covers:
${digest}
${BK_RULES}
Task: ${task}
Every item has its model answer in "a" (printed only on the teacher's answer key).
Reply with ONLY JSON: {"groups":[{"title":"${kind === 'exam' ? 'س١/ علّل ما يأتي' : 'النشاط الأول: املأ الفراغ'}","marks":${kind === 'exam' ? 20 : 0},"k":"why|def|mcq|fill|tf|q|calc","items":[{"q":"...","opts":["only for mcq"],"a":"..."${lv ? ',"lvl":1' : ''},"marks":0}]}]}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal });
    const groups = ((v && v.groups) || []).map((g) => ({ title: FT(g.title), marks: +g.marks || 0, k: String(g.k || 'q'), items: (g.items || []).map(cleanQ).filter((x) => x.q) })).filter((g) => g.items.length);
    return groups;
  }
  // a chemical equation that the program found unbalanced, fixed once
  async function fixChem(rep, b, why, o) {
    const prompt = `This chemical equation in a school booklet (${(rep.meta || {}).stage || ''}) is wrong: ${b.lhs} → ${b.rhs}${b.cond ? ' (' + b.cond + ')' : ''}.
Problem found by a program: ${why}.
Give the correct, balanced equation of the same reaction (smallest whole-number coefficients, real formulas).
Reply with ONLY JSON: {"lhs":"...","rhs":"...","cond":"${b.cond || ''}"}`;
    const v = await ask(prompt, { json: true, tier: 'default', signal: o && o.signal });
    return v || {};
  }
  const cleanQ = (x) => ({ q: FT(x && x.q), a: FT(x && x.a), opts: Array.isArray(x && x.opts) ? x.opts.map(FT).slice(0, 6) : undefined, lvl: +(x && x.lvl) === 2 ? 2 : 1, see: String((x && x.see) || ''), marks: +(x && x.marks) || 0, page: String((x && x.page) || '') });

  function reportDigest(rep, max) {
    const out = [];
    rep.outline.forEach((sec) => {
      if (sec.kind === 'refs') return;
      const b = ((rep.sections || {})[sec.id] || {}).blocks || [];
      const txt = b.filter((x) => x.t === 'p' || x.t === 'h').map((x) => x.text).join(' ').replace(/\[\[[^\]]+\]\]/g, '');
      out.push(`## ${sec.title}\n${clip(txt, Math.max(300, Math.floor((max || 9000) / Math.max(1, rep.outline.length))))}`);
    });
    return out.join('\n\n');
  }
  // dedication, thanks or abstract (abstract from the written report)
  async function frontText(rep, kind, o) {
    const m = rep.meta || {};
    const ask1 = {
      dedication: `Write a short dedication page (2 to 4 short lines) for this student report, warm and modest, the kind Iraqi university students write (to parents, family, teachers, or whoever the note says). No names unless given.`,
      thanks: `Write a short acknowledgements page (one paragraph, 60 to 100 words) thanking ${m.instructor ? 'the supervisor ' + m.instructor : 'the supervisor'}${m.department ? ', the ' + m.department : ''}${m.college ? ' at ' + m.college : ''}, and whoever helped. Modest, formal, no flattery.`,
      abstract: `Write the abstract of this report: one paragraph of 120 to 180 words saying what the report covers, how (method or approach), the main results or points, and the conclusion. Only state what the report itself says. Then give 4 to 6 keywords.`,
      abstractEn: `Write the ENGLISH abstract of this report (for a graduation research): one paragraph of 120 to 180 words in formal academic English saying what the research covers, its aim, method, main results and conclusion. Only state what the report itself says; never add numbers it does not contain. Then give 4 to 6 English keywords.`,
      handout: `Write a ONE-PAGE summary handout for the examining committee at the student's defence: short labelled parts (each 1 to 3 lines): the problem or topic, the aims, the method, the main results or points (3 to 5 short points), and the conclusion. Only what the report itself says; never add numbers it does not contain. Total under 260 words.`,
    }[kind];
    const prompt = `${header(rep)}
${/^abstract|handout/.test(kind) ? 'The report text (excerpts per section):\n' + reportDigest(rep, 9000) : ''}
${o && o.note ? 'Note from the student: ' + clip(o.note, 400) : ''}
Task: ${ask1}
Write in ${kind === 'abstractEn' ? 'English' : LANG(rep)}. Plain text, no markdown, no quotes around it.${kind === 'handout' ? ' Put each part on its own line as "label: text"; put each result point on its own line starting with "- ".' : ''}
Reply with ONLY JSON: {"text":"...","keywords":"${/^abstract/.test(kind) ? 'comma separated' : ''}"}`;
    const v = await ask(prompt, { json: true, tier: 'default', signal: o && o.signal });
    return { text: String((v && v.text) || '').trim(), keywords: String((v && v.keywords) || '').trim() };
  }
  // the presentation, written as slides (not cut from the report)
  async function deck(rep, count, o) {
    const ids = [];
    const secs = rep.outline.filter((x) => x.kind !== 'refs').map((sec, i) => {
      const b = ((rep.sections || {})[sec.id] || {}).blocks || [];
      const figs = b.filter((x) => x.t === 'fig').map((x, k) => { const id = `${sec.id}#f${k}`; ids.push(id); return `${id} (figure: ${clip(x.caption || x.idea || '', 90)})`; });
      const eqs = b.filter((x) => x.t === 'eq').map((x) => { ids.push(`eq:${x.id}`); return `eq:${x.id} (${clip(x.tex, 60)})`; });
      const probs = b.filter((x) => x.t === 'prob').map((x) => { ids.push(`prob:${x.id}`); return `prob:${x.id} (worked example: ${clip(x.title || x.text, 70)})`; });
      const tabs = b.filter((x) => x.t === 'table').map((x, k) => { const id = `${sec.id}#t${k}`; ids.push(id); return `${id} (table: ${clip(x.caption || '', 70)})`; });
      const txt = b.filter((x) => x.t === 'p' || x.t === 'h' || x.t === 'ul' || x.t === 'ol').map((x) => x.text || (x.items || []).join('; ')).join(' ').replace(/\[\[[^\]]+\]\]/g, '');
      return `### section ${i + 1} (id ${sec.id}): ${sec.title}\n${clip(txt, 1600)}\nThings you may show: ${[...figs, ...eqs, ...probs, ...tabs].join('; ') || 'none'}`;
    });
    const n = Math.max(6, Math.min(40, count || 12));
    const prompt = `${header(rep)}
You are writing the slides of a student presentation from this report. Write it AS A PRESENTATION: short points a student says out loud, not paragraphs cut from the report.
${secs.join('\n\n')}

Task: plan about ${n} slides in total (between ${n - 1} and ${n + 1}), not counting the title slide, the contents slide, the references slide and the closing slide (the tool adds those). Spread the slides over the sections by how much each one matters.
For each slide:
- "sec": the section id it belongs to.
- "title": short slide title (max 7 words).
- "points": 2 to 5 points, each at most 12 words, in ${LANG(rep)}. A point is one idea, a number, or a comparison, never a whole paragraph. No ending full stops. Keep [[S..]] citation tokens out of points.
- "show": one id from "Things you may show" when a figure, equation, worked example or table helps this slide, else "". Use each id at most once, and show every worked example and the most important figures somewhere.
- "notes": what the student says on this slide, 40 to 80 words, natural spoken ${rep.lang === 'en' ? 'English' : 'Modern Standard Arabic'}, explaining the points in order. This goes in the speaker notes.
Reply with ONLY JSON: {"slides":[{"sec":"...","title":"...","points":["..."],"show":"","notes":"..."}]}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    const okIds = new Set(ids), okSec = new Set(rep.outline.map((x) => x.id));
    const list = ((v && v.slides) || []).filter((x) => x && okSec.has(String(x.sec))).map((x) => ({
      sec: String(x.sec), title: FT(clip(String(x.title || ''), 90)), points: (Array.isArray(x.points) ? x.points : []).map((p) => FT(String(p).replace(/\[\[[^\]]+\]\]/g, '').trim())).filter(Boolean).slice(0, 6),
      show: okIds.has(String(x.show || '')) ? String(x.show) : '', notes: FT(String(x.notes || '').replace(/\[\[[^\]]+\]\]/g, '').trim()),
    }));
    return list;
  }

  // pages on the institution's own site that show its official logo (links only; the page can't fetch pictures)
  async function findLogo(rep, which, o) {
    const m = rep.meta || {};
    const who = which === 'dept' ? [m.department, m.college, m.university].filter(Boolean).join(', ') : [m.university].filter(Boolean).join(', ');
    const prompt = `Use web search to find where the OFFICIAL logo of this institution can be downloaded: ${who} (Iraq unless the name says otherwise).
Prefer the institution's own website (for Iraqi universities usually a .edu.iq domain), then its official Facebook page, then Wikipedia/Wikimedia Commons file pages. Only list pages you actually saw in the search results; never guess a URL. At most 4.
Reply with ONLY JSON in a \`\`\`json fence: {"pages":[{"url":"https://...","title":"short name of the page","where":"own site | facebook | wikimedia | other"}]}`;
    const r = await ask(prompt, { json: true, search: true, tier: 'default', signal: o && o.signal });
    const seen = new Set((r.sources || []).map((x) => String(x.url || x).replace(/\/$/, '')));
    const list = ((r.value && r.value.pages) || []).filter((x) => x && /^https:\/\//.test(String(x.url || '')));
    // keep links the search really returned when it says which ones it saw
    return seen.size ? list.filter((x) => seen.has(String(x.url).replace(/\/$/, '')) || [...seen].some((u) => u.startsWith(String(x.url).split('/').slice(0, 3).join('/')))) : list;
  }

  async function proofread(rep, idx, o) {
    const sec = rep.outline[idx];
    const blocks = ((rep.sections[sec.id] || {}).blocks || []).map((b, i) => ({ i, t: b.t, text: b.text, items: b.items }));
    const prompt = `You are proofreading section "${sec.title}" of a university report written in ${LANG(rep)}.
Report title: ${rep.title}
What this section should cover: ${sec.brief || ''}
Blocks (JSON, i = block index):
${JSON.stringify(blocks).slice(0, 60000)}
1) List spelling, grammar and punctuation mistakes only (for Arabic: hamzas, ta marbuta/ha, alif maqsura/ya, wrong letters, missing spaces, wrong punctuation). Each fix: the block index, the exact wrong text as it appears (short, unique within that block) and the corrected text. Do not touch [[S..]] tokens, do not rewrite style, do not change meaning.
2) List real problems with content and order only: a paragraph that belongs to another section, repetition, a claim that contradicts another, a heading that does not match its text. Be brief. Empty list if none.
Reply with ONLY JSON: {"fixes":[{"b":0,"find":"...","replace":"..."}],"notes":["..."]}`;
    const v = await ask(prompt, { json: true, tier: 'default', signal: o && o.signal });
    return { fixes: (v && v.fixes) || [], notes: (v && v.notes) || [] };
  }

  // Format a student's ready-written report into structured chapters & references without rewriting from scratch
  async function formatReport(rep, o) {
    const prompt = `You are a careful academic formatter helping format a student's ALREADY WRITTEN university report in ${LANG(rep)}.
${header(rep)}
Student's ready report text:
"""${clip(rep.materialText, 65000)}"""
${rep.studentRefs ? 'Student references list:\n"""' + clip(rep.studentRefs, 6000) + '"""' : ''}

Task:
1) Split the student's text faithfully into logical sections (e.g. Introduction, main chapters, Conclusion) keeping the student's own meaning and wording — fix ONLY obvious typos, broken line breaks, Arabic hamzas/punctuation, and spacing. Do NOT invent new paragraphs or rewrite the student's text from scratch.
2) Extract any references found at the end (or in studentRefs) into "sources", and keep inline citation links using [[S1]], [[S2]] where the text cites them (if the text already had [1], [2], map them to [[S1]], [[S2]]).
3) Use clean block objects inside each section: {"t":"h","text":"subheading"}, {"t":"p","text":"paragraph"}, {"t":"ul","items":[...]}, {"t":"ol","items":[...]}, {"t":"table","caption":"...","head":[...],"rows":[[...]]}.
Reply with ONLY JSON:
{"title":"report title (keep given title if present)","sections":[{"title":"section title","brief":"one short line","blocks":[{"t":"p","text":"..."}]}],"sources":[{"apa":"...","ieee":"...","foot":"...","intext":"...","url":"","year":"","type":"book|article|web","lang":"${rep.lang === 'en' ? 'en' : 'ar'}"}]}`;
    const v = await ask(prompt, { json: true, tier: 'complex', signal: o && o.signal, onText: o && o.onText });
    const rawSecs = Array.isArray(v && v.sections) ? v.sections : [];
    const sections = rawSecs.map((s) => ({
      title: FT((s && s.title) || 'فقرة'),
      brief: FT((s && s.brief) || ''),
      body: cleanSection({ blocks: (s && s.blocks) || [], slide: [] }),
    })).filter((s) => s.body.blocks.length);
    const sources = Array.isArray(v && v.sources) ? v.sources.filter((x) => x && (x.apa || x.ieee || x.foot)) : [];
    return { title: FT((v && v.title) || rep.title || ''), sections, sources };
  }

  window.AI = { STAGES, formatReport, editLesson, readBook, bookletPlan, writeLesson, examPaper, fixChem, bkTicks, toFoot, verifyQuotes, readTemplate, findLogo, toIEEE, frontText, deck, isTech, verifySection, fixProblem, fixEquation, checkDiagram, cleanSection, init, ask, canSearch, canImages, maxImages, errText, findSources, checkSource, outline, writeSection, editSection, diagram, readImages, describePhotos, proofread, wordsBudget, parseJSON };
})();
