/* رتّبلي — PDF with real text.
   Each page is drawn twice: its pictures, boxes and lines as one background image (text hidden),
   then every word on top as real text in the same font, at the place the page layout put it.
   So the words can be selected, searched and copied, and print sharp at any size. */
(function () {
  'use strict';
  const FILES = {
    naskh400: 'fonts/NotoNaskh-400.ttf', naskh700: 'fonts/NotoNaskh-700.ttf',
    cairo700: 'fonts/Cairo-700.ttf', cairo800: 'fonts/Cairo-800.ttf',
    taj400: 'fonts/Tajawal-Regular.ttf', taj500: 'fonts/Tajawal-Medium.ttf', taj700: 'fonts/Tajawal-Bold.ttf',
    amiri400: 'fonts/Amiri-400.ttf', amiri700: 'fonts/Amiri-700.ttf',
    src400: 'fonts/SourceSerif-400.ttf', src700: 'fonts/SourceSerif-700.ttf', src400i: 'fonts/SourceSerif-400i.ttf',
    lib400: 'fonts/LibSerif-400.ttf', lib700: 'fonts/LibSerif-700.ttf', lib400i: 'fonts/LibSerif-400i.ttf', lib700i: 'fonts/LibSerif-700i.ttf',
  };
  const bytesCache = {};
  const AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  // Arabic letters form right-to-left runs; Arabic-Indic digits (٠١٢…) read left to right, like any number
  const ARRUN = /[\u0600-\u065F\u066A\u066D-\u06EF\u06FA-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u200C\u200D\u0640]+|[\u0660-\u0669\u06F0-\u06F9\u066B\u066C]+|[^\u0600-\u065F\u066A\u066D-\u06EF\u06FA-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u200C\u200D\u0640\u0660-\u0669\u06F0-\u06F9\u066B\u066C]+/g;
  const ARDIG = /^[\u0660-\u0669\u06F0-\u06F9\u066B\u066C]+$/;
  const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '«': '»', '»': '«', '‹': '›', '›': '‹' };

  function keyFor(fam, w, it) {
    const f = fam.replace(/["']/g, '').trim().toLowerCase();
    if (f === 'naskh' || f === 'noto naskh arabic') return w >= 600 ? 'naskh700' : 'naskh400';
    if (f === 'cairo') return w >= 800 ? 'cairo800' : 'cairo700';
    if (f === 'tajawal') return w >= 700 ? 'taj700' : w >= 500 ? 'taj500' : 'taj400';
    if (f === 'amiri') return w >= 600 ? 'amiri700' : 'amiri400';
    if (f === 'srcserif') return it ? 'src400i' : w >= 600 ? 'src700' : 'src400';
    if (f === 'libserif' || f === 'times new roman' || f === 'serif' || f === 'tinos') return 'lib' + (w >= 600 ? '700' : '400') + (it ? 'i' : '');
    return null;
  }

  async function pdf(pages, onProgress, info) {
    await Promise.all([EXP.load('lib/pdf-lib.min.js'), EXP.load('lib/fontkit.umd.min.js'), EXP.load('lib/html2canvas.min.js')]);
    const P = window.PDFLib;
    const { PDFDocument, PDFOperator, PDFName, PDFHexString, PDFNumber } = P;
    const O = P.PDFOperatorNames;
    const doc = await PDFDocument.create();
    doc.registerFontkit(window.fontkit);
    info = info || {};
    if (info.title) doc.setTitle(info.title);
    if (info.author) doc.setAuthor(info.author);
    if (info.lang) doc.setLanguage(info.lang);
    doc.setCreator('رتّبلي'); doc.setProducer('رتّبلي');
    // page size from the pages themselves (A4, or A5 for a booklet)
    const w0 = (pages[0] && pages[0].offsetWidth) || 794, h0 = (pages[0] && pages[0].offsetHeight) || 1123;
    const PW = 595.28 * w0 / 794, PH = 841.89 * h0 / 1123;

    // fonts, loaded when first needed
    const fonts = {};
    async function font(key) {
      if (fonts[key]) return fonts[key];
      if (!bytesCache[key]) bytesCache[key] = await (await fetch(FILES[key])).arrayBuffer();
      // fonts whose letters can't be mapped back to text are only read for their outlines, not embedded
      const dirty = /^naskh/.test(key);
      const pf = dirty ? null : await doc.embedFont(bytesCache[key], { subset: false });
      const fk = dirty ? window.fontkit.create(new Uint8Array(bytesCache[key])) : pf.embedder.font;
      const os2 = fk['OS/2'];
      const typo = os2 && (os2.fsSelection & 128);
      const asc = typo ? os2.typoAscender : fk.ascent, desc = typo ? os2.typoDescender : fk.descent;
      const rec = { key, pf, fk, upm: fk.unitsPerEm, asc, desc, map: new Map(), dirty };
      fonts[key] = rec;
      if (dirty) return rec;
      // our own text map: each glyph drawn → the letters it stands for (copy and search)
      pf.embedder.embedUnicodeCmap = function (context) {
        const rows = [...rec.map.entries()].filter(([, v]) => v.cps.length).sort((a, b) => a[0] - b[0]);
        const hx = (n) => n.toString(16).padStart(4, '0');
        const u16 = (cp) => (cp < 0x10000 ? hx(cp) : hx(0xD800 + ((cp - 0x10000) >> 10)) + hx(0xDC00 + ((cp - 0x10000) & 0x3FF)));
        const parts = [];
        for (let i = 0; i < rows.length; i += 100) {
          const ch = rows.slice(i, i + 100);
          parts.push(`${ch.length} beginbfchar\n${ch.map(([id, v]) => `<${hx(id)}> <${v.cps.map(u16).join('')}>`).join('\n')}\nendbfchar`);
        }
        const cmap = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${parts.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
        return context.register(context.flateStream(cmap));
      };
      pf.embedder.computeWidths = function () {
        const out = [];
        [...rec.map.entries()].sort((a, b) => a[0] - b[0]).forEach(([id, v]) => { out.push(id, [Math.round(v.adv * 1000 / rec.upm)]); });
        return out;
      };
      fonts[key] = rec;
      return rec;
    }

    // preview copy for a customer: page pictures only (nothing to copy), smaller, with رتّبلي · نموذج across every page
    if (info.watermark) {
      for (let i = 0; i < pages.length; i++) {
        onProgress && onProgress(i + 1, pages.length);
        const src = await window.html2canvas(pages[i], { scale: 1.25, backgroundColor: '#ffffff', useCORS: true, logging: false });
        // a fresh canvas: html2canvas leaves its own transform and clip on the one it returns
        const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
        const g = cv.getContext('2d');
        g.drawImage(src, 0, 0); src.width = src.height = 0;
        g.save();
        g.globalAlpha = 0.16; g.fillStyle = '#1E2A4A';
        g.font = `800 ${Math.round(cv.width / 9)}px Cairo, Tajawal, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
        const mark = info.watermark;
        [0.2, 0.5, 0.8].forEach((fy) => { g.save(); g.translate(cv.width / 2, cv.height * fy); g.rotate(-Math.PI / 6); g.fillText(mark, 0, 0); g.restore(); });
        g.restore();
        const jpg = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.72));
        cv.width = cv.height = 0;
        const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
        const page = doc.addPage([PW, PH]);
        page.drawImage(img, { x: 0, y: 0, width: PW, height: PH });
        await new Promise((r) => setTimeout(r, 0));
      }
      return new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' });
    }
    for (let i = 0; i < pages.length; i++) {
      onProgress && onProgress(i + 1, pages.length);
      const el = pages[i];
      // 1. background: the page with every letter made invisible
      const canvas = await window.html2canvas(el, {
        scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false,
        onclone: (d) => { const st = d.createElement('style'); st.textContent = '.pg,.pg *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;text-decoration-color:transparent!important}'; d.head.appendChild(st); },
      });
      const jpg = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.86));
      canvas.width = canvas.height = 0;
      const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
      const page = doc.addPage([PW, PH]);
      page.drawImage(img, { x: 0, y: 0, width: PW, height: PH });

      // 2. the words
      const pr = el.getBoundingClientRect();
      const k = PW / pr.width;
      const items = await collect(el, pr);
      const ops = [], gops = [];
      const op = (n, ...a) => ops.push(PDFOperator.of(n, a));
      const gop = (n, ...a) => gops.push(PDFOperator.of(n, a));
      const N = (v) => PDFNumber.of(+(+v).toFixed(3));
      const xoNames = {};
      // a glyph drawn as its outline, reused across the page (for fonts whose letters can't be copied as text)
      const glyphXO = (rec, gid) => {
        const kk = rec.key + ':' + gid;
        if (xoNames[kk]) return xoNames[kk];
        if (!rec.xo) rec.xo = new Map();
        let ref = rec.xo.get(gid);
        if (!ref) {
          const g = rec.fk.getGlyph(gid);
          const pops = []; let cx = 0, cy = 0;
          const po = (n, ...a) => pops.push(PDFOperator.of(n, a.map(N)));
          for (const c of g.path.commands) {
            const a = c.args;
            if (c.command === 'moveTo') { po(O.MoveTo, a[0], a[1]); cx = a[0]; cy = a[1]; }
            else if (c.command === 'lineTo') { po(O.LineTo, a[0], a[1]); cx = a[0]; cy = a[1]; }
            else if (c.command === 'quadraticCurveTo') { po(O.AppendBezierCurve, cx + 2 / 3 * (a[0] - cx), cy + 2 / 3 * (a[1] - cy), a[2] + 2 / 3 * (a[0] - a[2]), a[3] + 2 / 3 * (a[1] - a[3]), a[2], a[3]); cx = a[2]; cy = a[3]; }
            else if (c.command === 'bezierCurveTo') { po(O.AppendBezierCurve, a[0], a[1], a[2], a[3], a[4], a[5]); cx = a[4]; cy = a[5]; }
            else if (c.command === 'closePath') pops.push(PDFOperator.of(O.ClosePath));
          }
          pops.push(PDFOperator.of(O.FillNonZero));
          const bb = g.bbox;
          const xo = doc.context.formXObject(pops, { BBox: [bb.minX - 2, bb.minY - 2, bb.maxX + 2, bb.maxY + 2].map((v) => Math.round(v)) });
          ref = doc.context.register(xo);
          rec.xo.set(gid, ref);
        }
        xoNames[kk] = page.node.newXObject('G' + Object.keys(xoNames).length, ref);
        return xoNames[kk];
      };
      const keys = {};
      let curF = null, curS = 0, curC = '';
      op(O.BeginText);
      for (const it of items) {
        const rec = await font(it.font);
        if (!rec.dirty && !keys[it.font]) keys[it.font] = page.node.newFontDictionary(rec.pf.name, rec.pf.ref);
        const sizePt = it.size * k;
        if (!rec.dirty && (curF !== it.font || Math.abs(curS - sizePt) > 0.01) ) { op(O.SetFontAndSize, keys[it.font], PDFNumber.of(+sizePt.toFixed(3))); curF = it.font; curS = sizePt; }
        if (curC !== it.color) { op(O.NonStrokingColorRgb, ...it.rgb.map((v) => PDFNumber.of(+v.toFixed(3)))); curC = it.color; }
        let run;
        try { run = rec.fk.layout(it.text, undefined, undefined, undefined, it.ar ? 'rtl' : 'ltr'); } catch (e) { continue; }
        const rec0 = rec;
        const sc = sizePt / rec.upm;
        const adv = run.positions.reduce((s, q) => s + q.xAdvance, 0) * sc;
        if (!adv) continue;
        let sx = (it.w * k) / adv;
        if (!(sx > 0.55 && sx < 1.8)) sx = 1;
        // baseline from the line box of the element's own font
        const prim = await font(it.prim);
        const base = it.top + it.h * (prim.asc / (prim.asc - prim.desc));
        const y = PH - (base - pr.top) * k;
        let x = (it.left - pr.left) * k;
        const x0 = x;
        // letters with joined shapes are written in reverse inside one glyph, so a reader puts them back right
        const cpsOf = (g) => { const c = [...(g.codePoints || [])]; return it.ar ? c.reverse() : c; };
        if (rec0.dirty) {
          // visible: the outlines; copyable: the same word in a font whose letters map cleanly, drawn invisible
          gop(O.PushGraphicsState); gop(O.NonStrokingColorRgb, ...it.rgb.map(N));
          run.glyphs.forEach((g, j) => {
            const q = run.positions[j];
            if (g.path && g.path.commands.length) {
              gop(O.PushGraphicsState);
              gop(O.ConcatTransformationMatrix, N(sc * sx), N(0), N(0), N(sc), N(x + q.xOffset * sc * sx), N(y + q.yOffset * sc));
              gop(O.DrawObject, glyphXO(rec0, g.id));
              gop(O.PopGraphicsState);
            }
            x += q.xAdvance * sc * sx;
          });
          gop(O.PopGraphicsState);
          const alt = await font(rec0.key === 'naskh700' ? 'amiri700' : 'amiri400');
          if (!keys[alt.key]) keys[alt.key] = page.node.newFontDictionary(alt.pf.name, alt.pf.ref);
          let r2; try { r2 = alt.fk.layout(it.text, { liga: false, dlig: false, calt: false, kern: false, mark: false, mkmk: false, curs: false }, undefined, undefined, it.ar ? 'rtl' : 'ltr'); } catch (e) { continue; }
          const sc2 = sizePt / alt.upm;
          // the hidden copy is spaced by each letter's own width, so a reader sees one unbroken word
          const g2 = r2.glyphs.filter((g) => (g.codePoints || []).length); // joining pieces with no letter of their own add no width
          const adv2 = g2.reduce((s, g) => s + (g.advanceWidth || 0), 0) * sc2;
          if (!adv2) continue;
          const sx2 = (it.w * k) / adv2;
          op(O.SetFontAndSize, keys[alt.key], N(sizePt)); curF = alt.key; curS = sizePt;
          op(O.SetTextRenderingMode, N(3));
          let x2 = x0;
          g2.forEach((g) => {
            if (!alt.map.has(g.id)) alt.map.set(g.id, { cps: cpsOf(g), adv: g.advanceWidth });
            op(O.SetTextMatrix, N(sx2), N(0), N(0), N(1), N(x2), N(y));
            op(O.ShowText, PDFHexString.of(g.id.toString(16).padStart(4, '0')));
            x2 += (g.advanceWidth || 0) * sc2 * sx2;
          });
          op(O.SetTextRenderingMode, N(0));
          continue;
        }
        run.glyphs.forEach((g, j) => {
          const q = run.positions[j];
          if (!rec.map.has(g.id)) rec.map.set(g.id, { cps: cpsOf(g), adv: g.advanceWidth });
          op(O.SetTextMatrix, N(sx), N(0), N(0), N(1), N(x + q.xOffset * sc * sx), N(y + q.yOffset * sc));
          op(O.ShowText, PDFHexString.of(g.id.toString(16).padStart(4, '0')));
          x += q.xAdvance * sc * sx;
        });
      }
      op(O.EndText);
      page.pushOperators(...gops, ...ops);
      await new Promise((r) => setTimeout(r, 0));
    }
    const out = await doc.save({ useObjectStreams: true });
    return new Blob([out], { type: 'application/pdf' });
  }

  // every visible word on the page: its text, box, font and colour
  async function collect(root, pr) {
    const out = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.closest('svg,style,script,.mjx,mjx-container')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const styleCache = new Map();
    let n;
    while ((n = walker.nextNode())) {
      const p = n.parentElement;
      let st = styleCache.get(p);
      if (!st) {
        const cs = getComputedStyle(p);
        if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) { styleCache.set(p, { skip: true }); continue; }
        const m = cs.color.match(/[\d.]+/g) || ['0', '0', '0'];
        const alpha = m.length > 3 ? +m[3] : 1;
        const fams = cs.fontFamily.split(',').map((s) => s.trim());
        const w = parseInt(cs.fontWeight, 10) || 400, it = cs.fontStyle !== 'normal';
        const keys = fams.map((f) => keyFor(f, w, it)).filter(Boolean);
        const latinFb = 'lib' + (w >= 600 ? '700' : '400') + (it ? 'i' : '');
        const arFb = w >= 600 ? 'naskh700' : 'naskh400';
        st = { skip: alpha < 0.05, size: parseFloat(cs.fontSize), rgb: m.slice(0, 3).map((v) => +v / 255), color: m.slice(0, 3).join(','), keys, latinFb, arFb, rtl: cs.direction === 'rtl', prim: keys[0] || latinFb };
        styleCache.set(p, st);
      }
      if (st.skip) continue;
      const text = n.nodeValue;
      const rx = /\S+/g; let mt;
      while ((mt = rx.exec(text))) {
        const w0 = mt.index, word = mt[0];
        ARRUN.lastIndex = 0; let sm;
        while ((sm = ARRUN.exec(word))) {
          const a = w0 + sm.index, seg = sm[0];
          const ar = AR.test(seg) && !ARDIG.test(seg);
          // split again where the font changes (a letter the first font does not have)
          const pieces = await byFont(seg, ar, st);
          let off = a;
          for (const pc of pieces) {
            range.setStart(n, off); range.setEnd(n, off + pc.t.length);
            const rs = [...range.getClientRects()].filter((r) => r.width > 0.3 && r.height > 0.3);
            if (rs.length === 1) push(out, pc, rs[0], st, ar, pr);
            else if (rs.length > 1) {
              // broken over two lines: letter by letter
              for (let c = 0; c < pc.t.length; c++) {
                range.setStart(n, off + c); range.setEnd(n, off + c + 1);
                const r1 = [...range.getClientRects()].filter((r) => r.width > 0.3)[0];
                if (r1) push(out, { t: pc.t[c], font: pc.font }, r1, st, ar, pr);
              }
            }
            off += pc.t.length;
          }
        }
      }
    }
    range.detach && range.detach();
    return out;
  }
  function push(out, pc, r, st, ar, pr) {
    if (r.right < pr.left || r.left > pr.right || r.bottom < pr.top || r.top > pr.bottom) return;
    let t = pc.t;
    // brackets and marks next to Arabic in a right-to-left line are shown mirrored and reversed
    if (!ar && st.rtl && !/[\p{L}\p{N}]/u.test(t)) t = [...t].reverse().map((c) => MIRROR[c] || c).join('');
    out.push({ text: t, ar, font: pc.font, prim: st.prim, size: st.size, rgb: st.rgb, color: st.color, left: r.left, top: r.top, w: r.width, h: r.height });
  }
  const coverage = {};
  async function fkFor(key) {
    if (coverage[key]) return coverage[key];
    if (!bytesCache[key]) bytesCache[key] = await (await fetch(FILES[key])).arrayBuffer();
    coverage[key] = window.fontkit.create(new Uint8Array(bytesCache[key]));
    return coverage[key];
  }
  async function byFont(seg, ar, st) {
    const chain = [...st.keys, ar ? st.arFb : st.latinFb, st.latinFb, 'lib400'];
    const out = [];
    for (const ch of seg) {
      const cp = ch.codePointAt(0);
      let pick = chain[chain.length - 1];
      if (cp === 0x200C || cp === 0x200D || cp === 0x0640 || (cp >= 0x064B && cp <= 0x065F) || cp === 0x0670) pick = out.length ? out[out.length - 1].font : chain[0];
      else for (const kk of chain) { const f = await fkFor(kk); if (f.hasGlyphForCodePoint(cp)) { pick = kk; break; } }
      if (out.length && out[out.length - 1].font === pick) out[out.length - 1].t += ch;
      else out.push({ t: ch, font: pick });
    }
    return out;
  }

  window.PX = { pdf };
})();
