/* رتّبلي — bridge: gives the report tool the same window.claude.use(...) services it had inside Claude,
   backed by our own server (Supabase): sample (AI), db (documents), user, assets (images), downloads. */
(function () {
  'use strict';
  const C = window.RB_CONFIG;
  const sb = window.supabase.createClient(C.url, C.anon, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'rattibli-auth' } });
  const RB = (window.RB = window.RB || {});
  RB.sb = sb;
  RB.fn = (name) => `${C.url}/functions/v1/${name}`;

  async function token() {
    const { data } = await sb.auth.getSession();
    return data && data.session ? data.session.access_token : '';
  }
  RB.uid = async () => { const { data } = await sb.auth.getSession(); return data && data.session ? data.session.user.id : null; };

  RB.api = async function (action, body, opt) {
    const t = await token();
    const r = await fetch(RB.fn('rattibli-api'), {
      method: 'POST',
      headers: Object.assign({ 'content-type': 'application/json', apikey: C.anon }, t ? { authorization: 'Bearer ' + t } : {}),
      body: JSON.stringify(Object.assign({ action }, body || {})),
      signal: opt && opt.signal,
    });
    let d = null; try { d = await r.json(); } catch (e) { d = null; }
    if (!d) throw { code: 'upstream_error', message: 'ما وصلت للسيرفر. تأكد من النت وجرّب.' };
    return d;
  };

  /* ---------- AI ---------- */
  function toDataURL(blob) {
    return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
  }
  async function shrink(blob, max) { // big photos → ≤ max px JPEG, so requests stay small
    try {
      const url = URL.createObjectURL(blob);
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      URL.revokeObjectURL(url);
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      if (s >= 1 && blob.size < 900000) return toDataURL(blob);
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.86);
    } catch (e) { return toDataURL(blob); }
  }
  async function imagesOf(list) {
    const out = [];
    for (const x of list || []) {
      if (!x) continue;
      if (typeof x === 'string' && x.startsWith('data:image/')) out.push(x);
      else if (x instanceof Blob) out.push(await shrink(x, 1600));
      else if (x.data && (x.mediaType || x.type)) out.push(`data:${x.mediaType || x.type};base64,${x.data}`);
    }
    return out;
  }
  // the free models write JSON with small slips; fix the common ones before giving up
  function repair(c) {
    let x = String(c);
    // {"t": "p": "..."} → {"t":"p","text":"..."}  and  {"t":"ul": [...]} → {"t":"ul","items":[...]}
    x = x.replace(/"t"\s*:\s*"(\w+)"\s*:\s*"/g, '"t":"$1","text":"');
    x = x.replace(/"t"\s*:\s*"(\w+)"\s*:\s*\[/g, '"t":"$1","items":[');
    // raw line breaks / tabs inside strings
    let out = '', inStr = false, esc = false;
    for (const ch of x) {
      if (inStr) {
        if (esc) { esc = false; out += ch; continue; }
        if (ch === '\\') { esc = true; out += ch; continue; }
        if (ch === '"') { inStr = false; out += ch; continue; }
        if (ch === '\n') { out += '\\n'; continue; }
        if (ch === '\r') continue;
        if (ch === '\t') { out += ' '; continue; }
        out += ch;
      } else { if (ch === '"') inStr = true; out += ch; }
    }
    x = out;
    x = x.replace(/,\s*([}\]])/g, '$1');            // trailing commas
    x = x.replace(/}\s*{/g, '},{');                    // missing comma between objects
    x = x.replace(/"\s*\n\s*"(?=[^"]*"\s*:)/g, '",\n"'); // missing comma between key/values
    return x;
  }
  function parseJSON(text) {
    const t = String(text || '').trim();
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const cands = [];
    if (fence) cands.push(fence[1]);
    cands.push(t);
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) cands.push(t.slice(a, b + 1));
    const a2 = t.indexOf('['), b2 = t.lastIndexOf(']');
    if (a2 >= 0 && b2 > a2) cands.push(t.slice(a2, b2 + 1));
    for (const c of cands) { try { return JSON.parse(c); } catch (e) { /* next */ } }
    for (const c of cands) { try { return JSON.parse(repair(c)); } catch (e) { /* next */ } }
    throw { code: 'invalid_json', message: 'no json' };
  }
  RB.parseJSON = parseJSON;
  // does the reference the model wrote carry the title of the record its link points to?
  const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'its', 'are', 'was', 'that', 'this', 'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'التي', 'الذي', 'and']);
  const toks = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').map((w) => w.replace(/^ال(?=\p{L}{3})/u, '')).filter((w) => w.length >= 3 && !STOP.has(w));
  RB.titleOk = function (s, title) {
    const want = [...new Set(toks(title))];
    if (!want.length) return true;
    const have = toks([s.apa, s.title, s.ieee, s.foot].join(' ')).join(' ');
    const hit = want.filter((w) => have.includes(w)).length;
    return hit >= Math.min(2, want.length) && hit / want.length >= 0.4;
  };
  // last resort for a section ({"blocks":[...]}): pull the headings, paragraphs and lists
  // out of a broken answer, or read a plain-text answer line by line
  const unq = (s) => { try { return JSON.parse('"' + s + '"'); } catch (e) { return s.replace(/\\n/g, ' ').replace(/\\"/g, '"'); } };
  function salvageBlocks(text) {
    const t = String(text || '');
    const blocks = [];
    const rx = /"t"\s*:\s*"(h|p|ph|ul|ol)"\s*[,:]?\s*(?:"(?:text|items)"\s*:\s*)?(?:"((?:[^"\\]|\\.)*)(?:"(?!\s*:)|$)|\[((?:\s*"(?:[^"\\]|\\.)*"\s*,?)*)\])/g;
    let m;
    while ((m = rx.exec(t))) {
      if (m[2] != null) { if (m[1] === 'ul' || m[1] === 'ol') continue; const v = unq(m[2]).trim(); if (v) blocks.push({ t: m[1], text: v }); }
      else if (m[3] != null) { const items = (m[3].match(/"((?:[^"\\]|\\.)*)"/g) || []).map((q) => unq(q.slice(1, -1)).trim()).filter(Boolean); if (items.length) blocks.push({ t: m[1] === 'ol' ? 'ol' : 'ul', items }); }
    }
    let slide = [];
    const sm = t.match(/"slide"\s*:\s*\[([\s\S]*?)\]/);
    if (sm) slide = (sm[1].match(/"((?:[^"\\]|\\.)*)"/g) || []).map((q) => unq(q.slice(1, -1)).trim()).filter(Boolean);
    if (blocks.length) return { blocks, slide };
    if (/[{}]/.test(t)) return null;
    // plain text answer
    let list = null;
    t.split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
      const li = l.match(/^(?:[-•*]|\d+[.)-])\s+(.+)/);
      if (li) { if (!list) { list = { t: /^\d/.test(l) ? 'ol' : 'ul', items: [] }; blocks.push(list); } list.items.push(li[1].replace(/\*\*/g, '')); return; }
      list = null;
      const h = l.match(/^#{1,4}\s*(.+)/);
      if (h || (l.length < 70 && !/[.!؟?:،]$/.test(l))) blocks.push({ t: 'h', text: (h ? h[1] : l).replace(/\*\*/g, '') });
      else blocks.push({ t: 'p', text: l });
    });
    return blocks.some((b) => b.t === 'p') ? { blocks, slide } : null;
  }
  // the free models sometimes answer a bare list or another key name instead of the
  // {"key": [...]} shape the prompt asks for: put it back in the asked shape
  function expected(prompt) {
    const t = String(prompt);
    const at = Math.max(t.lastIndexOf('JSON'), t.lastIndexOf('json'));
    const tail = at >= 0 ? t.slice(at) : t.slice(-1500);
    const m = tail.match(/\{\s*"([A-Za-z_][\w]*)"\s*:\s*([\[{"]?)/);
    return m ? { k: m[1], obj: m[2] === '{' } : { k: '', obj: false };
  }
  const expectedKey = (prompt) => expected(prompt).k;
  function shape(v, prompt) {
    const { k, obj } = expected(prompt);
    if (!k || v == null) return v;
    if (Array.isArray(v)) return obj ? v : { [k]: v };
    if (typeof v === 'object' && !(k in v)) {
      // asked {"prob":{...}} and got the inner object itself
      if (obj && Object.keys(v).length > 1) return { [k]: v };
      const arrs = Object.keys(v).filter((x) => Array.isArray(v[x]));
      if (arrs.length === 1) { const o = Object.assign({}, v); o[k] = v[arrs[0]]; return o; }
    }
    return v;
  }
  RB.shape = shape;

  // worked problems: the calculator, not the model, has the last word on every number.
  // Each step's formula is recomputed from the given data; the step's value and the number its
  // equation ends with are set to the computed result (an equation written as "... = 0" gets
  // "⇒ I = 5 A" added), so later steps and the final answers follow the right numbers.
  RB.mathFix = function (b) {
    const CK = window.CK;
    if (!CK || !b || b.t !== 'prob') return b;
    const same = (a, c) => a.every((x, i) => Math.abs(x - c[i]) < 1e-9);
    const close = (a, c, t) => { const m = Math.max(Math.abs(a), Math.abs(c)); return m < 1e-12 || Math.abs(a - c) / m <= t; };
    const vars = {};
    (b.given || []).forEach((g) => { if (!g || !g.n) return; const pu = CK.parseUnit(g.u); const v = +g.v; if (pu && isFinite(v)) vars[g.n] = { v: v * pu.f, d: pu.d }; });
    const symOf = (n) => { const f = (b.find || []).find((x) => x.n === n); return f && f.tex ? f.tex : String(n).replace(/_(\w+)$/, '_{$1}'); };
    (b.steps || []).forEach((st) => {
      const c = st && st.calc;
      if (!c || !c.expr) return;
      let r; try { r = CK.evaluate(c.expr, vars); } catch (e) { return; }
      const pu = CK.parseUnit(c.u);
      if (!pu || !same(r.d, pu.d)) { if (c.n) vars[c.n] = r; return; }
      const val = +(r.v / pu.f).toPrecision(4);
      c.v = val;
      const tex = String(st.tex || '');
      const ln = CK.lastNumber(tex);
      const unitTex = c.u ? '\\,' + CK.texUnit(c.u) : '';
      if (ln) {
        let shown = ln.v, su = null;
        if (ln.u) { su = CK.parseUnit(ln.u); if (su && same(su.d, pu.d)) shown = ln.v * su.f / pu.f; else su = null; }
        if (!close(shown, val, 0.012)) {
          if (ln.v === 0) {
            st.tex = tex + ' \\;\\Rightarrow\\; ' + symOf(c.n) + ' = ' + CK.texNum(val) + unitTex;
          } else {
            const inUnit = su ? val * pu.f / su.f : val;
            st.tex = tex.slice(0, tex.lastIndexOf('=') + 1) + ' ' + CK.texNum(+inUnit.toPrecision(4)) + (su ? '\\,\\mathrm{' + ln.u + '}' : unitTex);
          }
        }
      } else if (c.n) {
        st.tex = (tex ? tex + ' \\;\\Rightarrow\\; ' : '') + symOf(c.n) + ' = ' + CK.texNum(val) + unitTex;
      }
      if (c.n) vars[c.n] = { v: val * pu.f, d: pu.d };
    });
    return b;
  };
  function current() {
    const S = window.__rbS; const r = S && S.rep;
    return r ? {
      rid: String(r.id || ''),
      pages: r.pages || r.lessonsCount || 5,
      title: String(r.title || '').slice(0, 200),
      mode: String(r.mode || ''),
      output: String(r.output || ''),
      doc: String(r.doc || ''),
    } : {};
  }
  async function call(prompt, opt, json) {
    opt = opt || {};
    if (opt.signal && opt.signal.aborted) throw { code: 'cancelled' };
    const t = await token();
    if (!t) { window.dispatchEvent(new CustomEvent('rb:login')); throw { code: 'session_expired', message: 'لازم تسجّل دخول من جديد.' }; }
    const strong = /^You are a strict engineering professor|^A worked example in the report/.test(String(prompt));
    const body = Object.assign({ prompt: String(prompt), json: !!json, search: !!opt.webSearch, alt: !!opt.alt || strong }, current());
    if (opt.images && opt.images.length) body.images = await imagesOf(opt.images);
    let r;
    try {
      r = await fetch(RB.fn('rattibli-ai'), {
        method: 'POST', headers: { 'content-type': 'application/json', apikey: C.anon, authorization: 'Bearer ' + t },
        body: JSON.stringify(body), signal: opt.signal,
      });
    } catch (e) {
      if (e && e.name === 'AbortError') throw { code: 'cancelled' };
      throw { code: 'upstream_error', message: 'انقطع الاتصال بالسيرفر. تأكد من النت وجرّب مرة ثانية.' };
    }
    let d = null; try { d = await r.json(); } catch (e) { d = null; }
    if (!d) throw { code: 'upstream_error', message: 'صار خلل مؤقت بالسيرفر. جرّب مرة ثانية.' };
    if (!d.ok) {
      if (d.code === 'no_balance' || d.code === 'plan_expired') window.dispatchEvent(new CustomEvent('rb:wallet', { detail: d }));
      if (d.code === 'session_expired') window.dispatchEvent(new CustomEvent('rb:login'));
      throw { code: d.code === 'rate_limited' ? 'rate_limited_rb' : d.code, message: d.message || 'صار خطأ.' };
    }
    RB.last = d; window.dispatchEvent(new CustomEvent('rb:used'));
    if (opt.onText) { try { opt.onText({ text: d.text }); } catch (e) { /* ignore */ } }
    return d;
  }
  const sample = async function (prompt, opt) {
    const d = await call(prompt, opt, false);
    return { text: d.text, sources: d.sources || [], truncated: !!d.truncated };
  };
  sample.json = async function (prompt, opt) {
    const d = await call(prompt, opt, true);
    try { return shape(parseJSON(d.text), prompt); } catch (e) { /* one more try below */ }
    // second try goes to another free provider, with a stricter reminder
    const d2 = await call(prompt + '\n\nIMPORTANT: reply with ONLY one complete, valid JSON value. Every block object must have its keys, for example {"t":"p","text":"..."}. No text before or after it, no comments, no trailing commas, every string closed.', Object.assign({}, opt, { alt: true }), true);
    try { return shape(parseJSON(d2.text), prompt); } catch (e) { /* salvage below */ }
    if (expectedKey(prompt) === 'blocks') {
      const v = salvageBlocks(d2.text) || salvageBlocks(d.text);
      if (v) return v;
    }
    throw { code: 'invalid_json', message: 'no json' };
  };
  sample.limits = async () => ({ webSearch: true, images: { maxCount: 6 } });

  /* ---------- db: documents under data/users/<uid>/... ---------- */
  let UID = null;
  const strip = (p) => {
    const root = 'data/users/' + UID;
    p = String(p || '');
    if (p === root) return '';
    if (!p.startsWith(root + '/')) throw { code: 'forbidden', message: 'bad path' };
    return p.slice(root.length + 1);
  };
  const clone = (o) => JSON.parse(JSON.stringify(o === undefined ? null : o));
  function docRef(rel) {
    return {
      id: rel.split('/').pop(),
      async get() {
        const { data, error } = await sb.from('rb_docs').select('data').eq('user_id', UID).eq('path', rel).maybeSingle();
        if (error) throw { code: 'db', message: error.message };
        return { id: rel.split('/').pop(), exists: !!data, data: () => (data ? data.data : undefined) };
      },
      async set(obj) {
        const { error } = await sb.from('rb_docs').upsert({ user_id: UID, path: rel, data: clone(obj), updated_at: new Date().toISOString() });
        if (error) throw { code: /size|octet|check/i.test(error.message) ? 'quota_exceeded' : 'db', message: error.message };
      },
      async delete() {
        const { error } = await sb.from('rb_docs').delete().eq('user_id', UID).eq('path', rel);
        if (error) throw { code: 'db', message: error.message };
      },
    };
  }
  function collRef(rel) {
    return {
      doc: (id) => docRef(rel ? rel + '/' + id : String(id)),
      async get() {
        let q = sb.from('rb_docs').select('path,data').eq('user_id', UID);
        q = rel ? q.like('path', rel.replace(/[%_]/g, '\\$&') + '/%').not('path', 'like', rel.replace(/[%_]/g, '\\$&') + '/%/%') : q.not('path', 'like', '%/%');
        const { data, error } = await q.order('updated_at', { ascending: false }).limit(1000);
        if (error) throw { code: 'db', message: error.message };
        return { docs: (data || []).map((r) => ({ id: r.path.split('/').pop(), data: () => r.data })) };
      },
    };
  }
  const db = { collection: (p) => collRef(strip(p)), doc: (p) => docRef(strip(p)) };

  /* ---------- assets ---------- */
  const BUCKET = 'rattibli-assets';
  RB.assetUrl = (id) => (id && !String(id).startsWith('local-') ? sb.storage.from(BUCKET).getPublicUrl(id).data.publicUrl : '');
  const assets = {
    async upload(blob) {
      const uid = UID || (await RB.uid());
      if (!uid) throw { code: 'session_expired', message: 'لازم تسجّل دخول من جديد.' };
      const ext = (blob.type.split('/')[1] || 'bin').replace('jpeg', 'jpg').replace('svg+xml', 'svg').slice(0, 5);
      const rnd = Array.from(crypto.getRandomValues(new Uint8Array(12))).map((x) => x.toString(16).padStart(2, '0')).join('');
      const id = `${uid}/${Date.now().toString(36)}-${rnd}.${ext}`;
      const { error } = await sb.storage.from(BUCKET).upload(id, blob, { contentType: blob.type || 'application/octet-stream', upsert: false });
      if (error) throw { code: 'upload', message: error.message };
      return { id, url: RB.assetUrl(id) };
    },
  };
  RB.uploadReceipt = async function (file) {
    if (!file || !/^image\//.test(file.type || '')) throw { code: 'upload', message: 'اختار صورة واضحة للإيصال.' };
    const dataUrl = await shrink(file, 1400);
    const blob = await (await fetch(dataUrl)).blob();
    return assets.upload(blob);
  };

  /* ---------- downloads ---------- */
  const MIME = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', html: 'text/html', csv: 'text/csv', zip: 'application/zip', txt: 'text/plain' };
  const native = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const downloads = {
    async save({ filename, data }) {
      const ext = String(filename).split('.').pop().toLowerCase();
      const blob = data instanceof Blob ? data : new Blob([data], { type: MIME[ext] || 'application/octet-stream' });
      const name = String(filename).replace(/[\\/:*?"<>|]/g, '-').slice(0, 150);
      if (native()) {
        const P = window.Capacitor.Plugins;
        const b64 = (await toDataURL(blob)).split(',')[1];
        const w = await P.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' });
        try { await P.Share.share({ title: name, url: w.uri, dialogTitle: 'احفظ الملف أو أرسله' }); } catch (e) { /* closed */ }
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
  };

  const user = { id: async () => UID };

  window.claude = {
    async use(name) {
      if (!UID) UID = await RB.uid();
      if (!UID) throw { code: 'not_granted' };
      if (name === 'sample') return sample;
      if (name === 'db') return db;
      if (name === 'user') return user;
      if (name === 'assets') return assets;
      if (name === 'downloads') return downloads;
      throw { code: 'unknown' };
    },
  };
})();
