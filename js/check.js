/* رتّبلي — checks worked problems by itself: units → SI, each step recomputed, units of each result checked.
   Nothing here asks Claude: it is plain arithmetic, so a wrong number or unit is caught for sure. */
(function () {
  'use strict';
  // dimension vector: m, kg, s, A, K, mol, cd
  const Z = [0, 0, 0, 0, 0, 0, 0];
  const D = (m, kg, s, A, K, mol, cd) => [m || 0, kg || 0, s || 0, A || 0, K || 0, mol || 0, cd || 0];
  const U = {
    m: [1, D(1)], g: [1e-3, D(0, 1)], kg: [1, D(0, 1)], t: [1000, D(0, 1)], s: [1, D(0, 0, 1)], A: [1, D(0, 0, 0, 1)], K: [1, D(0, 0, 0, 0, 1)],
    mol: [1, D(0, 0, 0, 0, 0, 1)], cd: [1, D(0, 0, 0, 0, 0, 0, 1)],
    N: [1, D(1, 1, -2)], J: [1, D(2, 1, -2)], W: [1, D(2, 1, -3)], Pa: [1, D(-1, 1, -2)], V: [1, D(2, 1, -3, -1)], C: [1, D(0, 0, 1, 1)],
    F: [1, D(-2, -1, 4, 2)], H: [1, D(2, 1, -2, -2)], Ω: [1, D(2, 1, -3, -2)], ohm: [1, D(2, 1, -3, -2)], S: [1, D(-2, -1, 3, 2)],
    T: [1, D(0, 1, -2, -1)], Wb: [1, D(2, 1, -2, -1)], Hz: [1, D(0, 0, -1)], L: [1e-3, D(3)], l: [1e-3, D(3)],
    min: [60, D(0, 0, 1)], h: [3600, D(0, 0, 1)], hr: [3600, D(0, 0, 1)], day: [86400, D(0, 0, 1)],
    bar: [1e5, D(-1, 1, -2)], atm: [101325, D(-1, 1, -2)], eV: [1.602176634e-19, D(2, 1, -2)], cal: [4.184, D(2, 1, -2)], Wh: [3600, D(2, 1, -2)],
    VA: [1, D(2, 1, -3)], var: [1, D(2, 1, -3)], rpm: [1 / 60, D(0, 0, -1)], rps: [1, D(0, 0, -1)],
    rad: [1, Z], sr: [1, Z], deg: [Math.PI / 180, Z], '°': [Math.PI / 180, Z], '%': [0.01, Z], rev: [2 * Math.PI, Z], cycle: [1, Z],
    ft: [0.3048, D(1)], in: [0.0254, D(1)], mi: [1609.344, D(1)], lb: [0.45359237, D(0, 1)], lbf: [4.448222, D(1, 1, -2)], psi: [6894.757, D(-1, 1, -2)], hp: [745.7, D(2, 1, -3)],
    mmHg: [133.322, D(-1, 1, -2)], kgf: [9.80665, D(1, 1, -2)], tonne: [1000, D(0, 1)],
  };
  const PRE = { Y: 1e24, Z: 1e21, E: 1e18, P: 1e15, T: 1e12, G: 1e9, M: 1e6, k: 1e3, h: 1e2, da: 10, d: 0.1, c: 1e-2, m: 1e-3, 'µ': 1e-6, 'μ': 1e-6, u: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15 };
  const SUPN = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };

  function unitToken(tok) {
    if (U[tok]) return U[tok];
    for (const p of ['da', ...Object.keys(PRE).filter((x) => x !== 'da')]) {
      if (tok.startsWith(p) && tok.length > p.length && U[tok.slice(p.length)]) return [PRE[p] * U[tok.slice(p.length)][0], U[tok.slice(p.length)][1]];
    }
    return null;
  }
  // "kN·m", "m/s^2", "J/(kg·K)", "°C", "kΩ", "" → {f, d} or null
  function parseUnit(u) {
    let s = String(u == null ? '' : u).trim();
    if (!s || s === '1' || s === '-' || /^(unitless|dimensionless|بدون)$/i.test(s)) return { f: 1, d: Z.slice() };
    s = s.replace(/\\(?:mathrm|text|rm)\{([^{}]*)\}/g, '$1').replace(/\\Omega/g, 'Ω').replace(/\\mu|\\micro/g, 'μ').replace(/\\%/g, '%').replace(/\\,|\\ |~/g, ' ').replace(/\\cdot|·|×|\*/g, ' ').replace(/[{}]/g, '');
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^' + m.replace(/./g, (c) => SUPN[c]));
    s = s.replace(/°\s*C\b/g, 'K').replace(/°\s*F\b/g, 'K'); // temperature differences only
    s = s.replace(/\^\s*\(([^)]*)\)/g, '^$1');
    const parts = s.split('/');
    let f = 1; const d = Z.slice();
    for (let pi = 0; pi < parts.length; pi++) {
      const sign = pi === 0 ? 1 : -1;
      const toks = parts[pi].replace(/[()]/g, ' ').replace(/(\S)\.(\S)/g, '$1 $2').split(/\s+/).filter(Boolean);
      if (!toks.length && pi === 0) continue; // "1/s"
      for (const t0 of toks) {
        if (/^1$/.test(t0)) continue;
        const m = t0.match(/^(.+?)(?:\^?([+\-]?\d+(?:\.\d+)?))?$/);
        if (!m) return null;
        let name = m[1], ex = m[2] != null ? +m[2] : 1;
        if (name.endsWith('^')) name = name.slice(0, -1);
        const ut = unitToken(name);
        if (!ut) return null;
        f *= Math.pow(ut[0], sign * ex);
        for (let k = 0; k < 7; k++) d[k] += sign * ex * ut[1][k];
      }
    }
    return { f, d };
  }
  const dimEq = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
  const isZero = (a) => a.every((x) => Math.abs(x) < 1e-9);
  function dimName(d) {
    const n = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd'];
    const out = d.map((x, i) => (Math.abs(x) < 1e-9 ? '' : n[i] + (x === 1 ? '' : '^' + (+x.toFixed(3))))).filter(Boolean).join('·');
    return out || '1';
  }

  /* ---------- expressions with units ---------- */
  const FN1 = {
    sqrt: [Math.sqrt, 'root', 2], cbrt: [Math.cbrt, 'root', 3], abs: [Math.abs, 'same'],
    sin: [Math.sin, 'nodim'], cos: [Math.cos, 'nodim'], tan: [Math.tan, 'nodim'], asin: [Math.asin, 'nodim'], acos: [Math.acos, 'nodim'], atan: [Math.atan, 'nodim'],
    sinh: [Math.sinh, 'nodim'], cosh: [Math.cosh, 'nodim'], tanh: [Math.tanh, 'nodim'], exp: [Math.exp, 'nodim'], ln: [Math.log, 'nodim'], log: [Math.log10, 'nodim'], log10: [Math.log10, 'nodim'], log2: [Math.log2, 'nodim'],
    sind: [(x) => Math.sin(x * Math.PI / 180), 'nodim'], cosd: [(x) => Math.cos(x * Math.PI / 180), 'nodim'], tand: [(x) => Math.tan(x * Math.PI / 180), 'nodim'],
    asind: [(x) => Math.asin(x) * 180 / Math.PI, 'nodim'], acosd: [(x) => Math.acos(x) * 180 / Math.PI, 'nodim'], atand: [(x) => Math.atan(x) * 180 / Math.PI, 'nodim'],
  };
  function tokenize(src) {
    const out = []; let i = 0;
    const s = String(src).replace(/×|·/g, '*').replace(/−/g, '-').replace(/\*\*/g, '^');
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const num = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?/);
      if (num) { out.push({ k: 'n', v: parseFloat(num[0]) }); i += num[0].length; continue; }
      const id = s.slice(i).match(/^[A-Za-z_\u0370-\u03FF][A-Za-z0-9_\u0370-\u03FF]*/);
      if (id) { out.push({ k: 'id', v: id[0] }); i += id[0].length; continue; }
      if ('+-*/^(),'.includes(c)) { out.push({ k: c }); i++; continue; }
      throw new Error('رمز غير مفهوم: ' + c);
    }
    return out;
  }
  // value = {v, d}
  function evaluate(expr, vars) {
    const t = tokenize(expr); let p = 0;
    const peek = () => t[p], eat = (k) => { const x = t[p]; if (!x || x.k !== k) throw new Error('صيغة ناقصة'); p++; return x; };
    const add = (a, b, sub) => { if (!dimEq(a.d, b.d)) throw new Error(`جمع/طرح كميتين وحداتهما مختلفة (${dimName(a.d)} و ${dimName(b.d)})`); return { v: sub ? a.v - b.v : a.v + b.v, d: a.d }; };
    function primary() {
      const x = peek();
      if (!x) throw new Error('صيغة ناقصة');
      if (x.k === 'n') { p++; return { v: x.v, d: Z.slice() }; }
      if (x.k === '(') { p++; const v = sum(); eat(')'); return v; }
      if (x.k === '-') { p++; const v = power(); return { v: -v.v, d: v.d }; }
      if (x.k === '+') { p++; return power(); }
      if (x.k === 'id') {
        p++;
        if (peek() && peek().k === '(') {
          p++;
          const args = [sum()];
          while (peek() && peek().k === ',') { p++; args.push(sum()); }
          eat(')');
          const name = x.v;
          if (name === 'min' || name === 'max') { args.forEach((a) => { if (!dimEq(a.d, args[0].d)) throw new Error('min/max بوحدات مختلفة'); }); return { v: Math[name](...args.map((a) => a.v)), d: args[0].d }; }
          if (name === 'atan2') { if (!dimEq(args[0].d, args[1].d)) throw new Error('atan2 بوحدات مختلفة'); return { v: Math.atan2(args[0].v, args[1].v), d: Z.slice() }; }
          if (name === 'pow') { if (!isZero(args[1].d)) throw new Error('أس بوحدة'); return { v: Math.pow(args[0].v, args[1].v), d: args[0].d.map((q) => q * args[1].v) }; }
          const f = FN1[name];
          if (!f) throw new Error('دالة غير معروفة: ' + name);
          const a = args[0];
          if (f[1] === 'nodim' && !isZero(a.d)) throw new Error(`${name}() لازم يأخذ رقم بدون وحدة، أخذ ${dimName(a.d)}`);
          if (f[1] === 'root') return { v: f[0](a.v), d: a.d.map((q) => q / f[2]) };
          if (f[1] === 'same') return { v: f[0](a.v), d: a.d };
          return { v: f[0](a.v), d: Z.slice() };
        }
        if (Object.prototype.hasOwnProperty.call(vars, x.v)) { const q = vars[x.v]; return { v: q.v, d: q.d.slice() }; }
        if (x.v === 'pi' || x.v === 'π') return { v: Math.PI, d: Z.slice() };
        if (x.v === 'e') return { v: Math.E, d: Z.slice() };
        throw new Error('متغير غير معرّف: ' + x.v);
      }
      throw new Error('صيغة غير مفهومة');
    }
    function power() {
      const b = primary();
      if (peek() && peek().k === '^') {
        p++;
        const e = power();
        if (!isZero(e.d)) throw new Error('الأس لازم بدون وحدة');
        return { v: Math.pow(b.v, e.v), d: b.d.map((q) => q * e.v) };
      }
      return b;
    }
    function product() {
      let a = power();
      for (;;) {
        const x = peek();
        if (x && (x.k === '*' || x.k === '/')) { p++; const b = power(); a = x.k === '*' ? { v: a.v * b.v, d: a.d.map((q, i) => q + b.d[i]) } : { v: a.v / b.v, d: a.d.map((q, i) => q - b.d[i]) }; }
        else if (x && (x.k === 'id' || x.k === '(' || x.k === 'n')) { const b = power(); a = { v: a.v * b.v, d: a.d.map((q, i) => q + b.d[i]) }; } // implicit ×
        else return a;
      }
    }
    function sum() {
      let a = product();
      while (peek() && (peek().k === '+' || peek().k === '-')) { const op = t[p++].k; a = add(a, product(), op === '-'); }
      return a;
    }
    const r = sum();
    if (p < t.length) throw new Error('صيغة غير مفهومة بعد ' + (t[p - 1] ? (t[p - 1].v || t[p - 1].k) : ''));
    if (!isFinite(r.v)) throw new Error('الناتج مو رقم (قسمة على صفر؟)');
    return r;
  }

  const close = (a, b, tol) => { const t = tol || 0.01; if (a === b) return true; const m = Math.max(Math.abs(a), Math.abs(b)); return m < 1e-12 ? true : Math.abs(a - b) / m <= t; };

  // the number a step shows at the end of its equation, e.g. "= 3\times10^{6}\,\text{Pa}" → 3e6
  function lastNumber(tex) {
    const s = String(tex || '');
    const i = s.lastIndexOf('=');
    if (i < 0) return null;
    let r = s.slice(i + 1).replace(/\\[,;:! ]|~/g, ' ').replace(/\\left|\\right/g, '').replace(/\{,\}/g, '.').replace(/\{\s*\}/g, '');
    const m = r.match(/^\s*([+\-−]?\s*\d[\d\s]*(?:[.,]\d+)?)\s*(?:(?:\\times|\\cdot|×|·)\s*10\s*\^\s*\{?\s*([+\-−]?\s*\d+)\s*\}?)?/);
    if (!m) return null;
    let v = parseFloat(m[1].replace(/[\s]/g, '').replace('−', '-').replace(',', '.'));
    if (m[2]) v *= Math.pow(10, parseFloat(m[2].replace(/\s/g, '').replace('−', '-')));
    if (!isFinite(v)) return null;
    // unit right after the number, if any (to compare in the same unit)
    const rest = r.slice(m[0].length).replace(/^\s+/, '');
    const um = rest.match(/^\\(?:mathrm|text)\{([^{}]+)\}/);
    return { v, u: um ? um[1] : null };
  }

  /* ---------- a worked problem ---------- */
  // b = {given:[{n,v,u}], steps:[{tex, calc:{n,expr,v,u}}], find:[{n,u}]}
  function checkProblem(b) {
    const errs = [], warns = [];
    const vars = {};
    const vals = {};
    (b.given || []).forEach((g) => {
      if (!g || !g.n) return;
      const pu = parseUnit(g.u);
      if (!pu) { errs.push(`وحدة المعطى ${g.n} مو مفهومة: «${g.u}»`); return; }
      const v = +g.v;
      if (!isFinite(v)) { errs.push(`قيمة المعطى ${g.n} مو رقم`); return; }
      vars[g.n] = { v: v * pu.f, d: pu.d };
    });
    let calcs = 0;
    (b.steps || []).forEach((st, k) => {
      const c = st && st.calc;
      if (!c || !c.expr) return;
      calcs++;
      const lab = `الخطوة ${k + 1}`;
      let r;
      try { r = evaluate(c.expr, vars); } catch (e) { errs.push(`${lab}: ${e.message}`); return; }
      const pu = parseUnit(c.u);
      if (!pu) { errs.push(`${lab}: الوحدة «${c.u}» مو مفهومة`); vars[c.n] = r; return; }
      if (!dimEq(r.d, pu.d)) errs.push(`${lab}: الوحدة غلط، الحساب يطلع ${dimName(r.d)} والمكتوب ${c.u}`);
      const claimed = +c.v;
      const mine = r.v / pu.f;
      if (!isFinite(claimed)) errs.push(`${lab}: الناتج مو رقم`);
      else if (!close(mine, claimed)) errs.push(`${lab}: الناتج المكتوب ${fmt(claimed)} بس الحساب يطلع ${fmt(mine)} ${c.u}`);
      // the equation shown must end with the same number
      const ln = lastNumber(st.tex);
      if (ln && isFinite(claimed)) {
        let shown = ln.v;
        if (ln.u) { const su = parseUnit(ln.u); if (su && dimEq(su.d, pu.d)) shown = ln.v * su.f / pu.f; }
        if (!close(shown, claimed, 0.012)) errs.push(`${lab}: الرقم بالمعادلة (${fmt(ln.v)} ${ln.u || ''}) غير الرقم المحسوب (${fmt(claimed)} ${c.u || ''})`);
      }
      if (c.n) { vars[c.n] = { v: (isFinite(claimed) && close(mine, claimed) ? claimed * pu.f : r.v), d: pu.d }; vals[c.n] = { v: r.v, d: r.d }; }
    });
    if (!calcs) errs.push('المسألة ما بيها خطوات حساب أكدر أتحقق منها');
    (b.find || []).forEach((f) => {
      if (!f || !f.n) return;
      if (!vals[f.n] && !vars[f.n]) errs.push(`المطلوب ${f.tex || f.n} ما انحسب بالخطوات`);
      else { const pu = parseUnit(f.u); const q = vals[f.n] || vars[f.n]; if (pu && !dimEq(pu.d, q.d)) errs.push(`وحدة المطلوب ${f.n} (${f.u}) ما تطابق الحساب`); }
    });
    // the statement should mention the given numbers
    if (b.text) {
      const txt = String(b.text).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,(?=\d{3}\b)/g, '').replace(/٫/g, '.');
      (b.given || []).forEach((g) => {
        if (!g || g.const || !isFinite(+g.v)) return;
        const shown = [String(+g.v), String(+(+g.v).toPrecision(3))];
        if (!shown.some((x) => txt.includes(x))) warns.push(`المعطى ${g.n} = ${fmt(+g.v)} ${g.u || ''} ما مذكور بنص المسألة`);
      });
    }
    return { ok: !errs.length, errs, warns, vars, vals };
  }

  // final answers in the unit asked for: [{n, tex, v, u}]
  function answers(b) {
    const res = checkProblem(b);
    return (b.find || []).map((f) => {
      const q = res.vars[f.n];
      const pu = parseUnit(f.u);
      if (!q || !pu || !dimEq(pu.d, q.d)) return null;
      return { n: f.n, tex: f.tex || f.n, v: q.v / pu.f, u: f.u, d: f.d };
    }).filter(Boolean);
  }
  // compare our answer with an independent one {n, v, u}
  function sameAnswer(ours, theirs) {
    const a = parseUnit(ours.u), b = parseUnit(theirs.u);
    if (!a || !b || !dimEq(a.d, b.d)) return false;
    return close(ours.v * a.f, (+theirs.v) * b.f, 0.02);
  }

  function fmt(x) {
    if (!isFinite(x)) return String(x);
    const a = Math.abs(x);
    if (a !== 0 && (a >= 1e6 || a < 1e-3)) { const e = Math.floor(Math.log10(a)); const m = x / Math.pow(10, e); return `${+m.toPrecision(4)}e${e}`; }
    return String(+x.toPrecision(4));
  }
  // number → TeX (3 \times 10^{6})
  function texNum(x) {
    if (!isFinite(x)) return String(x);
    const a = Math.abs(x);
    if (a !== 0 && (a >= 1e6 || a < 1e-3)) { const e = Math.floor(Math.log10(a)); const m = x / Math.pow(10, e); return `${+m.toPrecision(4)} \\times 10^{${e}}`; }
    return String(+x.toPrecision(4));
  }
  // one spelling for every unit: ohm → Ω, kohm → kΩ, degC → °C
  function normUnit(u) {
    return String(u == null ? '' : u).trim()
      .replace(/\b(k|M|m)?ohms?\b/gi, (m0, p) => (p || '') + 'Ω').replace(/\bdeg\s*C\b/g, '°C').replace(/\bdeg\b/g, '°').replace(/\bmicro/gi, 'μ').replace(/\bu(?=[A-Z]|Ω)/g, 'μ');
  }
  // unit text → TeX
  function texUnit(u) {
    let s = normUnit(u);
    if (!s || s === '1') return '';
    if (/\\/.test(s)) return s;
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^{' + m.replace(/./g, (c) => SUPN[c]) + '}').replace(/\^([+\-]?\d+(?:\.\d+)?)/g, '^{$1}');
    s = s.replace(/°\s*C/g, '{}^{\\circ}\\mathrm{C}').replace(/°/g, '{}^{\\circ}').replace(/%/g, '\\%');
    s = s.replace(/·|\*/g, '\\cdot ').replace(/Ω/g, '\\Omega ').replace(/[μµ]/g, '\\mu ');
    return '\\mathrm{' + s + '}';
  }

  window.CK = { normUnit, parseUnit, evaluate, checkProblem, answers, sameAnswer, fmt, texNum, texUnit, lastNumber, dimName };
})();
