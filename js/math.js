/* رتّبلي — equations: TeX → SVG pictures (preview, PDF, slides) and → Word equations (OMML).
   MathJax is loaded only when a report has math. Everything is drawn locally, nothing goes online. */
(function () {
  'use strict';
  let ready = false, loading = null;
  const EX = 0.442; // MathJax: 1ex = 0.442em in its TeX font

  function load() {
    if (ready) return Promise.resolve(true);
    if (loading) return loading;
    window.MathJax = {
      loader: { load: [] },
      startup: { typeset: false },
      tex: { packages: { '[-]': ['html', 'require', 'bussproofs'] } },
      svg: { fontCache: 'none' },
      options: { enableMenu: false, enableEnrichment: false, enableAssistiveMml: false, enableExplorer: false },
    };
    loading = new Promise((res) => {
      const s = document.createElement('script');
      s.src = 'lib/tex-svg-full.js';
      s.onload = async () => { try { await window.MathJax.startup.promise; ready = true; res(true); } catch (e) { res(false); } };
      s.onerror = () => { loading = null; res(false); };
      document.head.appendChild(s);
    }).then((ok) => (ok ? loadOmml().then(() => ok) : ok));
    return loading;
  }
  let ommlP = null;
  function loadOmml() {
    if (window.mml2omml) return Promise.resolve(true);
    if (ommlP) return ommlP;
    ommlP = new Promise((res) => { const s = document.createElement('script'); s.src = 'lib/mml2omml.js'; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); });
    return ommlP;
  }

  /* Repair TeX that lost its backslashes in JSON: "\frac" read as form feed + "rac" and so on. */
  function fixTex(s) {
    return String(s == null ? '' : s)
      .replace(/\f/g, '\\f').replace(/\t/g, '\\t').replace(/\x08/g, '\\b').replace(/\r(?=[a-zA-Z])/g, '\\r')
      .replace(/\n(?=(?:abla|olimits|ewline|eq|ot|u|e|i)(?![A-Za-z]))/g, '\\n')
      .replace(/^\s*\$+|\$+\s*$/g, '').replace(/^\\\[|\\\]$/g, '').replace(/^\\\(|\\\)$/g, '').trim();
  }
  // in prose: \( .. \) → $ .. $, and repair TeX inside $..$
  function fixText(s) {
    return String(s == null ? '' : s)
      .replace(/\\\((.+?)\\\)/g, (m, t) => '$' + t + '$')
      .replace(/\$([^$\n]{1,400}?)\$/g, (m, t) => '$' + fixTex(t) + '$');
  }

  const cache = new Map();
  // TeX → {svg, w, h, va (em), err}
  function svgOf(tex, display) {
    const key = (display ? 'D' : 'I') + tex;
    if (cache.has(key)) return cache.get(key);
    let out;
    try {
      const node = window.MathJax.tex2svg(tex, { display: !!display });
      const svg = node.querySelector('svg');
      const err = !!node.querySelector('[data-mjx-error]') || /data-mml-node="merror"/.test(svg.outerHTML);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const w = parseFloat(svg.getAttribute('width')) * EX, h = parseFloat(svg.getAttribute('height')) * EX;
      const va = parseFloat((svg.style.verticalAlign || '0').replace('ex', '')) * EX;
      svg.removeAttribute('style'); svg.removeAttribute('role'); svg.removeAttribute('focusable'); svg.removeAttribute('aria-hidden');
      const s = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, '#1F2430');
      out = { svg: s, w, h, va, err };
    } catch (e) { out = { svg: '', w: 0, h: 0, va: 0, err: true }; }
    cache.set(key, out);
    return out;
  }
  const urls = new Map();
  // blob: links work in the page, in html2canvas and in exports (data: links may be blocked)
  const dataURL = (svg) => { if (!urls.has(svg)) urls.set(svg, URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))); return urls.get(svg); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // HTML for inline math inside text
  function inlineHTML(tex) {
    tex = fixTex(tex);
    if (!ready) return `<bdi dir="ltr" class="texraw">${esc(tex)}</bdi>`;
    const r = svgOf(tex, false);
    if (!r.svg || r.err) return `<bdi dir="ltr" class="texraw texerr">${esc(tex)}</bdi>`;
    return `<img class="mi" alt="" src="${dataURL(r.svg)}" style="width:${r.w.toFixed(3)}em;height:${r.h.toFixed(3)}em;vertical-align:${r.va.toFixed(3)}em">`;
  }
  // HTML for a display equation (no number)
  function displayHTML(tex, scale) {
    tex = fixTex(tex);
    if (!ready) return `<span class="texraw" dir="ltr">${esc(tex)}</span>`;
    const r = svgOf(tex, true);
    if (!r.svg || r.err) return `<span class="texraw texerr" dir="ltr">${esc(tex)}</span>`;
    const k = scale || 1.08;
    return `<img class="md" alt="" src="${dataURL(r.svg)}" style="width:${(r.w * k).toFixed(3)}em;max-width:100%;height:auto">`;
  }
  function hasError(tex, display) { if (!ready) return false; const r = svgOf(fixTex(tex), display); return !r.svg || r.err; }

  // TeX → PNG bytes for Word/PowerPoint pictures. px = size of 1em.
  async function png(tex, display, px) {
    const r = svgOf(fixTex(tex), display);
    if (!r.svg) return null;
    const em = px || 22, k = 3;
    const w = Math.max(1, Math.round(r.w * em)), h = Math.max(1, Math.round(r.h * em));
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = dataURL(r.svg); });
    const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h, type: 'png', dataURL: c.toDataURL('image/png') };
  }

  // TeX → OMML string for Word (null if not possible)
  function omml(tex, display) {
    try {
      if (!ready || !window.mml2omml) return null;
      tex = fixTex(tex);
      if (hasError(tex, display)) return null;
      // upright letters (units, \mathrm) must stay upright in Word too
      const mml = window.MathJax.tex2mml(tex, { display: !!display }).replace(/<mi([^>]*?)\smathvariant="normal"([^>]*)>([^<]*)<\/mi>/g, '<mtext$1$2>$3</mtext>')
        .replace(/<mi((?:(?!mathvariant)[^>])*)>([^<]{2,})<\/mi>/g, '<mtext$1>$2</mtext>'); // MPa, kN, sin: upright
      const o = window.mml2omml(mml).replace(/<m:sty m:val="undefined"\/>/g, '<m:sty m:val="p"/>').replace(/<m:rPr><m:nor\/><\/m:rPr>/g, '<m:rPr><m:sty m:val="p"/></m:rPr>').replace(/<m:nor\/>/g, '');
      return /^<m:oMath/.test(o) ? o : null;
    } catch (e) { return null; }
  }

  /* readable plain text for slides */
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω', times: '×', cdot: '·', pm: '±', leq: '≤', geq: '≥', le: '≤', ge: '≥', neq: '≠', approx: '≈', infty: '∞', sum: 'Σ', int: '∫', partial: '∂', nabla: '∇', degree: '°', circ: '°', rightarrow: '→', to: '→', propto: '∝', sqrt: '√', ldots: '…', cdots: '⋯' };
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺', n: 'ⁿ' };
  const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '-': '₋', '+': '₊' };
  function texPlain(tex) {
    let s = fixTex(tex);
    for (let k = 0; k < 4; k++) s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
    s = s.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname|textbf)\{([^{}]*)\}/g, '$1').replace(/\\left|\\right/g, '').replace(/\\[,;:! ]/g, ' ').replace(/\\quad|\\qquad/g, '  ');
    s = s.replace(/\^\{([^{}]*)\}|\^(.)/g, (m, a, b) => { const t = a != null ? a : b; return /^[0-9n+\-]+$/.test(t) ? t.replace(/./g, (c) => SUP[c] || c) : '^(' + t + ')'; });
    s = s.replace(/_\{([^{}]*)\}|_(.)/g, (m, a, b) => { const t = a != null ? a : b; const L2 = { a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' }; return /^[0-9+\-]+$/.test(t) ? t.replace(/./g, (c) => SUB[c] || c) : [...t].every((c) => SUB[c] || L2[c]) ? [...t].map((c) => SUB[c] || L2[c]).join('') : '_' + t; });
    s = s.replace(/\\([A-Za-z]+)/g, (m, w) => GREEK[w] || '').replace(/[{}]/g, '').replace(/\s{2,}/g, ' ').trim();
    return s;
  }

  window.MX = { load, ready: () => ready, fixTex, fixText, inlineHTML, displayHTML, hasError, png, omml, texPlain, svgOf };
})();
