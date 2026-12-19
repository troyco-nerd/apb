// One-time helper: turns an English page (.astro with literal copy) into a locale-aware template + an English copy
// dictionary. Visible text runs become dictionary strings (rendered with set:html), translatable attributes become
// dictionary entries, and internal hrefs become registry lookups. Anything it cannot convert safely is left in place
// and reported, so it can be finished by hand.
//
// Usage: node scripts/i18n/extract-page.mjs <src.astro> <Template> <copyName> [--dry]
//   e.g. node scripts/i18n/extract-page.mjs src/pages/faq.astro Faq faq
// Writes src/templates/<Template>.astro and src/i18n/pages/<copyName>.en.json
import fs from 'node:fs';
import { routeFromPath } from '../../src/i18n/registry.js';

const [, , srcFile, templateName, copyName, flag] = process.argv;
const src = fs.readFileSync(srcFile, 'utf8');
const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
const front = m[1];
const T = m[2];

const INLINE = new Set(['a', 'strong', 'em', 'b', 'i', 'br', 'span', 'u', 'small', 'mark', 'sup', 'sub', 'code', 'abbr', 'time']);
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr']);
const TRANSLATABLE_ATTRS = new Set(['alt', 'placeholder', 'aria-label', 'title', 'heading', 'subheading', 'submitLabel', 'callPrompt', 'eyebrow', 'lead', 'label', 'downloadLabel']);

// ---- tokenizer ----
function tokenize(s) {
  const out = [];
  let i = 0, textStart = 0;
  const pushText = (end) => { if (end > textStart) out.push({ t: 'text', v: s.slice(textStart, end) }); };
  const skipExpr = (j) => { // j at '{'; returns index after matching '}'
    let depth = 0, q = null;
    for (; j < s.length; j++) {
      const c = s[j];
      if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) return j + 1; }
    }
    throw new Error('unbalanced {');
  };
  while (i < s.length) {
    const c = s[i];
    if (c === '<' && s.startsWith('<!--', i)) {
      pushText(i); const e = s.indexOf('-->', i) + 3; out.push({ t: 'comment', v: s.slice(i, e) }); i = e; textStart = i; continue;
    }
    if (c === '<' && /[A-Za-z\/]/.test(s[i + 1] || '')) {
      pushText(i);
      let j = i + 1, q = null;
      while (j < s.length) {
        const d = s[j];
        if (q) { if (d === q) q = null; j++; continue; }
        if (d === '"' || d === "'") { q = d; j++; continue; }
        if (d === '{') { j = skipExpr(j); continue; }
        if (d === '>') break;
        j++;
      }
      const raw = s.slice(i, j + 1);
      const close = raw.startsWith('</');
      const nm = raw.match(/^<\/?([A-Za-z][\w:.-]*)/)[1];
      const selfClose = raw.endsWith('/>') || VOID.has(nm.toLowerCase());
      out.push({ t: 'tag', v: raw, name: nm, close, selfClose });
      i = j + 1; textStart = i;
      if (!close && (nm === 'script' || nm === 'style') && !selfClose) { // raw body
        const e = s.indexOf(`</${nm}`, i);
        out.push({ t: 'raw', v: s.slice(i, e) }); i = e; textStart = i;
      }
      continue;
    }
    if (c === '{') { pushText(i); const e = skipExpr(i); out.push({ t: 'expr', v: s.slice(i, e) }); i = e; textStart = i; continue; }
    i++;
  }
  pushText(s.length);
  return out;
}

// ---- attribute parsing ----
function parseAttrs(raw) {
  const inner = raw.replace(/^<\/?[A-Za-z][\w:.-]*/, '').replace(/\/?>$/, '');
  const attrs = [];
  let i = 0;
  while (i < inner.length) {
    while (/\s/.test(inner[i] || '')) i++;
    if (i >= inner.length) break;
    if (inner[i] === '{') { // spread / shorthand expression
      let d = 0, j = i; for (; j < inner.length; j++) { if (inner[j] === '{') d++; else if (inner[j] === '}') { d--; if (!d) { j++; break; } } }
      attrs.push({ name: null, raw: inner.slice(i, j) }); i = j; continue;
    }
    const nm = inner.slice(i).match(/^[^\s=\/>]+/)[0]; i += nm.length;
    if (inner[i] !== '=') { attrs.push({ name: nm, raw: nm, bool: true }); continue; }
    i++;
    let val, kind;
    if (inner[i] === '"' || inner[i] === "'") { const q = inner[i]; const e = inner.indexOf(q, i + 1); val = inner.slice(i + 1, e); kind = 'str'; i = e + 1; }
    else if (inner[i] === '{') { let d = 0, j = i, qq = null; for (; j < inner.length; j++) { const ch = inner[j]; if (qq) { if (ch === qq) qq = null; continue; } if (ch === '"' || ch === "'" || ch === '`') qq = ch; else if (ch === '{') d++; else if (ch === '}') { d--; if (!d) { j++; break; } } } val = inner.slice(i, j); kind = 'expr'; i = j; }
    else { const mm = inner.slice(i).match(/^[^\s>]+/)[0]; val = mm; kind = 'str'; i += mm.length; }
    attrs.push({ name: nm, val, kind, raw: kind === 'expr' ? `${nm}=${val}` : `${nm}="${val}"` });
  }
  return attrs;
}

const dict = { meta: {} };
let counter = 0;
const report = { dynamic: [], unbalanced: [], hrefsUnknown: [] };
const letters = /[A-Za-z\u00C0-\u024F]/;
const nextKey = () => 't' + String(++counter).padStart(3, '0');
const needsRaw = (s) => /[<&]/.test(s);

function mapHref(v) {
  if (!v.startsWith('/') || v.startsWith('//')) return null;
  const [pathPart, ...rest] = v.split(/(?=[?#])/);
  const suffix = rest.join('');
  const hit = routeFromPath(pathPart);
  if (!hit || hit.locale !== 'en') { report.hrefsUnknown.push(v); return null; }
  return { id: hit.route.id, suffix };
}

// Rebuild an opening tag, extracting translatable attrs and localizing hrefs.
function rewriteTag(tok) {
  const attrs = parseAttrs(tok.v);
  const isLayout = tok.name === 'Layout';
  const parts = attrs.map((a) => {
    if (a.name === null || a.bool || a.kind === 'expr') return a.raw;
    if (isLayout && (a.name === 'title' || a.name === 'description')) { dict.meta[a.name] = a.val; return `${a.name}={t.meta.${a.name}}`; }
    if (a.name === 'href') {
      const h = mapHref(a.val);
      if (h) return h.suffix ? `href={path('${h.id}', locale) + '${h.suffix}'}` : `href={path('${h.id}', locale)}`;
      return a.raw;
    }
    if (TRANSLATABLE_ATTRS.has(a.name) && letters.test(a.val) && !(tok.name === 'meta')) {
      const k = nextKey(); dict[k] = a.val; return `${a.name}={t.${k}}`;
    }
    return a.raw;
  });
  const sc = tok.selfClose && !VOID.has(tok.name.toLowerCase()) ? ' /' : tok.selfClose && tok.v.endsWith('/>') ? ' /' : '';
  return `<${tok.name}${parts.length ? ' ' + parts.join(' ') : ''}${sc}>`;
}

// Convert a run of inline tokens to a dictionary string (or null if it must stay as-is).
function runToString(run) {
  const exprs = [];
  let balance = 0;
  const stack = [];
  const pieces = run.map((tok) => {
    if (tok.t === 'text') return tok.v;
    if (tok.t === 'expr') {
      if (/^\{\s*(['"`]) \1\s*\}$/.test(tok.v) || /^\{\s*' '\s*\}$/.test(tok.v)) return ' ';
      exprs.push(tok.v.slice(1, -1)); return `{${exprs.length - 1}}`;
    }
    // inline tag
    if (tok.close) { const o = stack.pop(); if (!o || o.toLowerCase() !== tok.name.toLowerCase()) balance = 99; return `</${tok.name}>`; }
    const attrs = parseAttrs(tok.v);
    const out = attrs.map((a) => {
      if (a.kind === 'expr' || a.name === null) { balance = 99; return a.raw; }
      if (a.name === 'href') { const h = mapHref(a.val); }
      return a.bool ? a.name : `${a.name}='${a.val.replace(/'/g, '&#39;')}'`;
    });
    if (!tok.selfClose) stack.push(tok.name);
    return `<${tok.name}${out.length ? ' ' + out.join(' ') : ''}${tok.selfClose ? '>' : '>'}`;
  });
  if (stack.length || balance) return null;
  const s = pieces.join('').replace(/\s+/g, ' ').trim();
  const visible = s.replace(/<[^>]*>/g, '');
  if (!letters.test(visible.replace(/\{\d+\}/g, ''))) return { skip: true };
  return { s, exprs };
}

function isInline(tok) { return tok.t === 'tag' && INLINE.has(tok.name.toLowerCase()); }

// ---- transform ----
const tokens = tokenize(T);
const out = [];
let run = [];

function emitRaw(toks) { for (const tk of toks) out.push(tk.t === 'tag' ? tk.v : tk.v); }

function flush() {
  if (!run.length) return;
  const toks = run; run = [];
  // peel leading/trailing whitespace tokens and unwrap a single wrapper element (keep its markup in the template)
  let lead = [], trail = [];
  let body = toks.slice();
  while (body.length && body[0].t === 'text' && !body[0].v.trim()) lead.push(body.shift());
  while (body.length && body[body.length - 1].t === 'text' && !body[body.length - 1].v.trim()) trail.unshift(body.pop());
  // unwrap while first token opens a tag whose matching close is the last token
  const wrappers = [];
  while (body.length >= 2 && body[0].t === 'tag' && !body[0].close && !body[0].selfClose && body[body.length - 1].t === 'tag' && body[body.length - 1].close && body[body.length - 1].name === body[0].name) {
    // ensure the first tag's match is the last token
    let depth = 0, ok = true;
    for (let k = 0; k < body.length; k++) { const tk = body[k]; if (tk.t !== 'tag' || tk.name !== body[0].name || tk.selfClose) continue; depth += tk.close ? -1 : 1; if (depth === 0 && k < body.length - 1) { ok = false; break; } }
    if (!ok) break;
    wrappers.push([body.shift(), body.pop()]);
    while (body.length && body[0].t === 'text' && !body[0].v.trim()) body.shift();
    while (body.length && body[body.length - 1].t === 'text' && !body[body.length - 1].v.trim()) body.pop();
  }
  const res = body.length ? runToString(body) : { skip: true };
  const wrapOpen = wrappers.map(([o]) => (o.name === 'a' ? rewriteTag(o) : rewriteTag(o)));
  emitRaw(lead);
  out.push(...wrapOpen);
  if (res === null) {
    const hasText = body.some((tk) => tk.t === 'text' && letters.test(tk.v));
    if (hasText) report.unbalanced.push(body.filter((tk) => tk.t === 'text').map((tk) => tk.v.trim()).join(' ').slice(0, 70));
    emitRaw(body);
  } else if (res.skip) {
    emitRaw(body);
  } else {
    const k = nextKey(); dict[k] = res.s;
    out.push(res.exprs.length ? `<Fragment set:html={fmt(t.${k}, [${res.exprs.join(', ')}])} />` : `<Fragment set:html={t.${k}} />`);
  }
  for (const [, c] of wrappers.slice().reverse()) out.push(c.v);
  emitRaw(trail);
}

const stack = [];
for (const tok of tokens) {
  if (tok.t === 'text' || tok.t === 'expr') {
    // A standalone expression run with no text (e.g. {items.map(...)}) stays raw.
    run.push(tok);
    continue;
  }
  if (isInline(tok)) {
    if (tok.close && !run.some((r) => r.t === 'tag' && !r.close && r.name === tok.name && !r.closed)) { flush(); out.push(tok.v); continue; }
    if (tok.close) { for (let k = run.length - 1; k >= 0; k--) { const r = run[k]; if (r.t === 'tag' && !r.close && r.name === tok.name && !r.closed) { r.closed = true; break; } } }
    run.push(tok);
    continue;
  }
  flush();
  if (tok.t === 'tag' && !tok.close) out.push(rewriteTag(tok));
  else out.push(tok.v);
}
flush();

// Report text-bearing dynamic expressions left in place
for (const tk of tokens) if (tk.t === 'expr' && /=>|\.map\(|\?/.test(tk.v) && letters.test(tk.v.replace(/class[^"]*"[^"]*"/g, ''))) report.dynamic.push(tk.v.replace(/\s+/g, ' ').slice(0, 90));

// ---- frontmatter + output ----
const importsAdd = `import { loadCopy, fmt } from '../i18n/copy.js';\nimport { path } from '../i18n/registry.js';\n`;
const fm = front
  .replace(/^(import [^\n]*\n)+/m, (imports) => imports + importsAdd)
  + `\n\ninterface Props { locale: 'en' | 'es'; }\nconst { locale } = Astro.props;\nconst t = loadCopy('${copyName}', locale);`;
const body = out.join('');
if (flag !== '--dry') {
  fs.mkdirSync('src/templates', { recursive: true });
  fs.writeFileSync(`src/templates/${templateName}.astro`, `---\n${fm}\n---\n${body}`);
  fs.writeFileSync(`src/i18n/pages/${copyName}.en.json`, JSON.stringify(dict, null, 1) + '\n');
}
console.log(`${srcFile}: ${Object.keys(dict).length - 1 + Object.keys(dict.meta).length} strings; unbalanced=${report.unbalanced.length} dynamic=${report.dynamic.length} unknownHrefs=${[...new Set(report.hrefsUnknown)].length}`);
for (const u of report.unbalanced) console.log('  UNBALANCED:', u);
for (const d of report.dynamic) console.log('  DYNAMIC:', d);
for (const h of new Set(report.hrefsUnknown)) console.log('  HREF?:', h);
