/* رتّبلي — chemical equations: is it balanced, and how it prints. */
(function () {
  'use strict';
  const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  const norm = (s) => String(s || '').replace(/[₀-₉]/g, (c) => SUB[c]).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, ' ').trim();
  // atoms in one formula like Ca(OH)2, CuSO4·5H2O, [Fe(CN)6]3-
  function atoms(f) {
    f = f.replace(/\((s|l|g|aq)\)/gi, '').replace(/[+-]\d*$|\^?\d*[+-]$/, '').replace(/[\[\]{}]/g, (c) => (c === '[' || c === '{' ? '(' : ')'));
    const parts = f.split(/[·.•*]/);
    const total = {};
    parts.forEach((pt) => {
      let mult = 1;
      const m = pt.match(/^(\d+)(.*)$/); if (m) { mult = +m[1]; pt = m[2]; }
      const stack = [{}];
      const re = /([A-Z][a-z]?)(\d*)|(\()|(\))(\d*)/g;
      let x, seen = 0;
      while ((x = re.exec(pt))) {
        seen += x[0].length;
        if (x[1]) { const top = stack[stack.length - 1]; top[x[1]] = (top[x[1]] || 0) + (+x[2] || 1); }
        else if (x[3]) stack.push({});
        else if (x[4]) { const g = stack.pop() || {}; const k = +x[5] || 1; const top = stack[stack.length - 1] || {}; Object.keys(g).forEach((e) => { top[e] = (top[e] || 0) + g[e] * k; }); }
      }
      if (seen !== pt.length) throw new Error('bad formula ' + f);
      Object.keys(stack[0]).forEach((e) => { total[e] = (total[e] || 0) + stack[0][e] * mult; });
    });
    return total;
  }
  function side(s) {
    const tot = {};
    norm(s).split(/\s\+\s|\s*\+\s+|\s+\+\s*/).map((x) => x.trim()).filter(Boolean).forEach((term) => {
      const m = term.match(/^(\d+(?:\/\d+)?)\s*(.+)$/);
      const k = m ? (m[1].includes('/') ? m[1].split('/')[0] / m[1].split('/')[1] : +m[1]) : 1;
      const a = atoms(m ? m[2] : term);
      Object.keys(a).forEach((e) => { tot[e] = (tot[e] || 0) + a[e] * k; });
    });
    return tot;
  }
  function balanced(lhs, rhs) {
    try {
      const L = side(lhs), R = side(rhs);
      const els = [...new Set([...Object.keys(L), ...Object.keys(R)])];
      if (!els.length) return { ok: false, why: 'no formulas' };
      const off = els.filter((e) => Math.abs((L[e] || 0) - (R[e] || 0)) > 1e-9);
      return off.length ? { ok: false, why: off.map((e) => `${e}: ${L[e] || 0} on the left, ${R[e] || 0} on the right`).join('; ') } : { ok: true };
    } catch (e) { return { ok: false, why: 'could not read a formula' }; }
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 2H2O → <b>2</b>H<sub>2</sub>O ; states in small text
  function termHTML(t) {
    const m = t.match(/^(\d+(?:\/\d+)?)\s*(.+)$/);
    const co = m ? `<b class="co">${esc(m[1])}</b>` : '';
    let f = esc(m ? m[2] : t);
    f = f.replace(/\((s|l|g|aq)\)/gi, '<small>($1)</small>').replace(/([A-Za-z\)\]])(\d+)/g, '$1<sub>$2</sub>').replace(/(\d*[+-])$/, '<sup>$1</sup>');
    return co + f;
  }
  const sideHTML = (s) => norm(s).split(/\s*\+\s+|\s+\+\s*/).filter(Boolean).map(termHTML).join(' + ');
  function html(b) {
    return `<span class="chq" dir="ltr">${sideHTML(b.lhs)} <span class="arr">${b.cond ? `<i>${esc(b.cond)}</i>` : ''}<span class="ar">→</span></span> ${sideHTML(b.rhs)}</span>`;
  }
  const text = (b) => `${norm(b.lhs)} → ${norm(b.rhs)}`;
  window.CHEM = { balanced, atoms, html, text, norm };
})();
