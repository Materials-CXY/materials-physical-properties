// Build content data for 四象实验室 from 底稿_v2/全册.md
// Run: node build_content.mjs
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_MD = process.env.SIXIANG_SRC_MD || path.resolve(ROOT, '底稿/全册.md');
const FIG_DIR = path.join(ROOT, 'assets/figs');
const OUT = path.join(ROOT, 'assets/js/data.js');

const CHAPTER_META = {
  1: {
    en: 'THERMAL PROPERTIES', short: '热学', glyph: '热', accent: '#c9541f',
    tagline: '升温要吸多少热、热量怎样在材料里走、表面如何辐射、尺寸怎样胀、急冷急热会不会裂——五件事串成一条因果链。',
    question: '一块材料被加热以后，会发生什么？'
  },
  2: {
    en: 'ELECTRICAL PROPERTIES', short: '电学', glyph: '电', accent: '#1268a8',
    tagline: '从电子的漂移到能带，从电介质的极化到压电、铁电、超导与热电——掌握“带电的粒子怎样响应电场”。',
    question: '电场里的电子和离子，各自怎样行动？'
  },
  3: {
    en: 'MAGNETIC PROPERTIES', short: '磁学', glyph: '磁', accent: '#6440b5',
    tagline: '磁矩从哪里来、五种磁性怎样区分、磁畴如何翻转、磁滞回线记住了什么——从原子尺度一路推到技术磁化。',
    question: '一块磁铁的记忆，藏在哪里？'
  },
  4: {
    en: 'OPTICAL PROPERTIES', short: '光学', glyph: '光', accent: '#a9770b',
    tagline: '发光与激光、瑞利与拉曼散射、倍频与光参量放大——看光与材料相遇之后发生的那些事。',
    question: '光照进材料，除了被挡住，还能发生什么？'
  }
};

function normalizeTex(tex, display) {
  let t = tex.trim();
  t = t.replace(/ħ/g, '\\hbar ');
  t = t.replace(/;;/g, display ? '\\\\' : '\\quad ');
  // Unicode minus / nbsp / full-width spaces occasionally inside math
  t = t.replace(/\u00a0/g, ' ');
  return t;
}

function normPathToBase(p) {
  let s = p.trim();
  if (s.startsWith('fig:')) s = s.slice(4);
  s = s.replace(/\\/g, '/');
  return path.basename(s);
}

const raw = fs.readFileSync(SRC_MD, 'utf8');
const lines = raw.split(/\r?\n/);

const chapters = [];
let ch = null, sec = null;
let preBlocks = [];
let secCount = 0;

function currentBlocks() { return sec ? sec.blocks : preBlocks; }
function pushBlock(b) { currentBlocks().push(b); }

let i = 0;
let curTable = null;
let pendingColWidths = null;
function flushTable() {
  if (!curTable) return;
  if (curTable.rows.length >= 1) {
    const rows = curTable.rows;
    let head = null, body = rows;
    // separator row like |---|---|
    if (rows.length >= 2 && rows[1].every(c => /^:?-{2,}:?$/.test(c.trim()))) {
      head = rows[0]; body = rows.slice(2);
    }
    pushBlock({ t: 'table', head, rows: body, widths: pendingColWidths });
  }
  curTable = null;
  pendingColWidths = null;
}

while (i < lines.length) {
  let line = lines[i];

  // table column width hint from the source markdown: <!-- widths: 3,2,4 -->
  const mWidth = line.match(/^\s*<!--\s*widths:\s*([\d.,\s]+?)\s*-->\s*$/);
  if (mWidth) {
    flushTable();
    pendingColWidths = mWidth[1].split(',').map(s => parseFloat(s)).filter(n => n > 0);
    i++; continue;
  }
  // any other HTML comment in the source is a layout hint, never content
  if (/^\s*<!--[\s\S]*?-->\s*$/.test(line)) { i++; continue; }

  // tables (consecutive)
  if (/^\s*\|.*\|\s*$/.test(line)) {
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim());
    if (!curTable) curTable = { rows: [] };
    curTable.rows.push(cells);
    i++; continue;
  } else { flushTable(); }

  if (!line.trim()) { i++; continue; }

  // chapter
  let m = line.match(/^##\s+(第[一二三四五六七八九十]+章)[\s\u3000]+(.+?)\s*$/);
  if (m) {
    sec = null; preBlocks = []; secCount = 0;
    ch = { id: chapters.length + 1, num: m[1], title: m[2].trim(), sections: [], _pre: preBlocks, _meta: CHAPTER_META[chapters.length + 1] };
    chapters.push(ch);
    i++; continue;
  }
  if (!ch) { i++; continue; }

  // section h3
  m = line.match(/^###\s+([一二三四五六七八九十百零]+)、\s*(.+?)\s*$/);
  if (m) {
    secCount++;
    sec = {
      id: ch.id + '-' + secCount, num: m[1], title: m[2].trim(), raw: m[1] + '、' + m[2].trim(),
      blocks: [], toc: []
    };
    ch.sections.push(sec);
    i++; continue;
  }

  // subsection h4
  m = line.match(/^####\s+(.+?)\s*$/);
  if (m) {
    const sid = (sec ? sec.id : ch.id + '-0') + '-' + ((sec ? sec.toc.length : 0) + 1);
    pushBlock({ t: 'h4', id: sid, text: m[1].trim() });
    if (sec) sec.toc.push({ id: sid, text: m[1].trim() });
    i++; continue;
  }

  // display math (single or multi-line)
  if (/^\s*\$\$/.test(line)) {
    let tex = line.replace(/^\s*\$\$/, '');
    if (/\$\$\s*$/.test(tex)) {
      tex = tex.replace(/\$\$\s*$/, '');
      pushBlock({ t: 'math', tex: normalizeTex(tex, true), rawTex: tex.trim() });
      i++; continue;
    } else {
      let parts = [tex];
      i++;
      while (i < lines.length && !/\$\$\s*$/.test(lines[i])) { parts.push(lines[i]); i++; }
      if (i < lines.length) { parts.push(lines[i].replace(/\$\$\s*$/, '')); i++; }
      const t = parts.join('\n');
      pushBlock({ t: 'math', tex: normalizeTex(t, true), rawTex: t.trim() });
      continue;
    }
  }

  // FIGURE|path|width|caption
  if (line.startsWith('FIGURE|')) {
    const p = line.split('|');
    const src = normPathToBase(p[1] || '');
    pushBlock({ t: 'fig', src, width: parseFloat(p[2]) || 11, cap: (p[3] || '').trim() });
    i++; continue;
  }

  // FIGROW|ratio|caption|path|sub|path|sub...
  if (line.startsWith('FIGROW|')) {
    const p = line.split('|');
    const cap = (p[2] || '').trim();
    const items = [];
    for (let k = 3; k + 1 < p.length + 1; k += 2) {
      if (!p[k]) break;
      items.push({ src: normPathToBase(p[k]), sub: (p[k + 1] || '').trim() });
    }
    pushBlock({ t: 'figrow', ratio: parseFloat(p[1]) || 8.3, cap, items });
    i++; continue;
  }

  // bullet list item (ordered or unordered, nested by indentation)
  m = line.match(/^(\s*)(-|\d+\.)\s+(.*)$/);
  if (m) {
    const indent = m[1].replace(/\t/g, '  ').length;
    const depth = indent >= 4 ? 2 : indent >= 2 ? 1 : 0;
    pushBlock({ t: 'li', depth, ord: m[2] !== '-', num: m[2] !== '-' ? parseInt(m[2], 10) : null, text: m[3].trim() });
    i++; continue;
  }

  // paragraph (strip leading spaces)
  const txt = line.trim();
  if (txt) pushBlock({ t: 'p', text: txt });
  i++;
}
flushTable();

// ---- post process chapters: intro + key points ----
for (const c of chapters) {
  const pre = c._pre || [];
  c.intro = pre.filter(b => b.t === 'p').map(b => b.text);
  const kpIndex = c.intro.findIndex(t => t.startsWith('本章重点'));
  c.keyPoints = '';
  if (kpIndex >= 0) {
    c.keyPoints = c.intro[kpIndex].replace(/^本章重点[：:]\s*/, '');
    c.intro.splice(kpIndex, 1);
  }
  delete c._pre;
  c.numCn = c.num;
  c.en = c._meta.en; c.short = c._meta.short; c.glyph = c._meta.glyph;
  c.accent = c._meta.accent; c.tagline = c._meta.tagline; c.question = c._meta.question;
  delete c._meta;
}

// ---- collect terms & formulas ----
const terms = [];
const termSeen = new Set();
const formulas = [];
let fid = 0;

function plainInline(s) {
  return s
    .replace(/\*\*【([^】]+)】\*\*/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}^_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectFromText(text, c, s, nextMath) {
  // terms: a bullet may define several terms; split its text between markers
  const re = /\*\*【([^】]+)】\*\*/g;
  const ms = [...text.matchAll(re)];
  ms.forEach((m, idx) => {
    const term = m[1].trim();
    if (termSeen.has(term)) return;
    termSeen.add(term);
    const start = m.index + m[0].length;
    const end = idx + 1 < ms.length ? ms[idx + 1].index : text.length;
    let def = text.slice(start, end).trim().replace(/^[；;。，,\s]+/, '');
    const t = { id: 't' + (terms.length + 1), term, def, chapter: c.id, secId: s.id, secTitle: s.title };
    if (nextMath && /(为|：|:|则|式|定义为|关系为|表示为|写为|给出|如下)\s*$/.test(def)) t.formula = nextMath;
    terms.push(t);
  });
}

let lastText = '';
for (const c of chapters) {
  for (const s of c.sections) {
    lastText = '';
    for (let bi = 0; bi < s.blocks.length; bi++) {
      const b = s.blocks[bi];
      if (b.t === 'li' || b.t === 'p') {
        lastText = b.text;
        let nextMath = null;
        for (let k = bi + 1; k < Math.min(s.blocks.length, bi + 4); k++) {
          if (s.blocks[k].t === 'math') { nextMath = s.blocks[k].tex; break; }
          if (s.blocks[k].t === 'li' || s.blocks[k].t === 'p' || s.blocks[k].t === 'h4') break;
        }
        collectFromText(b.text, c, s, nextMath);
      }
      else if (b.t === 'h4') { lastText = ''; }
      else if (b.t === 'math') {
        fid++;
        let label = '';
        const lm = lastText.match(/\*\*【([^】]+)】\*\*/);
        if (lm) label = lm[1];
        formulas.push({
          id: 'f' + fid, tex: b.tex,
          chapter: c.id, secId: s.id, secTitle: s.title,
          label, context: plainInline(lastText).slice(0, 120)
        });
      }
    }
  }
  // intro terms (rare)
  for (const t of c.intro) collectFromText(t, c, c.sections[0] || { id: c.id + '-0', title: '本章导读' });
}

// ---- image dimensions (avoid layout shift) ----
const sizeCache = new Map();
function pngSize(src) {
  if (sizeCache.has(src)) return sizeCache.get(src);
  let out = null;
  try {
    const buf = fs.readFileSync(path.join(FIG_DIR, src));
    if (buf.length > 24 && buf.toString('ascii', 1, 4) === 'PNG') out = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  } catch (e) {}
  sizeCache.set(src, out);
  return out;
}
for (const c of chapters) for (const s of c.sections) for (const b of s.blocks) {
  if (b.t === 'fig') { const d = pngSize(b.src); if (d) { b.w = d.w; b.h = d.h; } }
  if (b.t === 'figrow') for (const it of b.items) { const d = pngSize(it.src); if (d) { it.w = d.w; it.h = d.h; } }
}

// ---- search text per section ----
for (const c of chapters) {
  for (const s of c.sections) {
    const parts = [];
    for (const b of s.blocks) {
      if (b.t === 'li' || b.t === 'p' || b.t === 'h4') parts.push(plainInline(b.text));
      else if (b.t === 'table') {
        if (b.head) parts.push(b.head.map(plainInline).join(' '));
        for (const r of b.rows) parts.push(r.map(plainInline).join(' '));
      } else if (b.t === 'fig' || b.t === 'figrow') parts.push(b.cap || '');
    }
    s.search = parts.join(' ').slice(0, 6000);
  }
}

// ---- collect figure srcs for existence check ----
const figSrcs = new Set();
for (const c of chapters) for (const s of c.sections) for (const b of s.blocks) {
  if (b.t === 'fig') figSrcs.add(b.src);
  if (b.t === 'figrow') for (const it of b.items) figSrcs.add(it.src);
}
const missing = [...figSrcs].filter(f => !fs.existsSync(path.join(FIG_DIR, f)));

// ---- KaTeX validation ----
const errors = [];
let mathCount = 0;
function validate(tex, display, where) {
  mathCount++;
  try { katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore' }); }
  catch (e) { errors.push({ where, tex: tex.slice(0, 140), msg: String(e.message).slice(0, 160) }); }
}
for (const c of chapters) for (const s of c.sections) for (const b of s.blocks) {
  if (b.t === 'math') validate(b.tex, true, `${c.id}/${s.id}`);
  if (b.t === 'li' || b.t === 'p' || b.t === 'h4') {
    const re = /\$([^$]+)\$/g; let mm;
    while ((mm = re.exec(b.text))) validate(mm[1], false, `${c.id}/${s.id} inline`);
  }
  if (b.t === 'table') {
    for (const row of [b.head || [], ...b.rows]) for (const cell of row) {
      const re = /\$([^$]+)\$/g; let mm;
      while ((mm = re.exec(cell))) validate(mm[1], false, `${c.id}/${s.id} table`);
    }
  }
}

// ---- stats ----
let nSec = 0, nSub = 0, nFig = 0;
for (const c of chapters) for (const s of c.sections) {
  nSec++; nSub += s.toc.length;
  nFig += s.blocks.filter(b => b.t === 'fig').length;
  nFig += s.blocks.filter(b => b.t === 'figrow').length * 2;
}

// Keep persistent question IDs and draw exam practice from classroom sections.
const SEC_IDS = new Map(chapters.flatMap(ch => ch.sections.map(section => [section.id, ch.id])));
const QUIZ_OBJ = (await import('./quiz.mjs')).QUIZ;
const TQUIZ = (await import('./tquiz.mjs')).TQUIZ;
const { HEAT_MAGNETISM_EXAM } = await import('./exam-heat-magnetism.mjs');
const { ELECTRIC_OPTICS_EXAM } = await import('./exam-electric-optics.mjs');
const { COVERAGE_EXAM } = await import('./exam-coverage.mjs');
const additions = [...HEAT_MAGNETISM_EXAM, ...ELECTRIC_OPTICS_EXAM, ...COVERAGE_EXAM].map(q => {
  const { ex, pts, ...question } = q;
  if (ex) question.exp = ex;
  if (pts) question.marks = pts;
  return question;
});
const quizAll = [];
for (const c of chapters) {
  quizAll.push(...QUIZ_OBJ.filter(q => q.ch === c.id), ...TQUIZ.filter(q => q.ch === c.id), ...additions.filter(q => q.ch === c.id));
}
// validate quiz
{
  const ids = new Set();
  for (const q of quizAll) {
    if (ids.has(q.id)) throw new Error('duplicate quiz id: ' + q.id);
    ids.add(q.id);
    if (!(q.ch >= 1 && q.ch <= 4)) throw new Error('bad ch: ' + q.id);
    if (SEC_IDS.get(q.src) !== q.ch) throw new Error('bad src: ' + q.id + ' -> ' + q.src);
    if (q.type === 'single' || q.type === 'tf') {
      if (!Array.isArray(q.opts) || !Number.isInteger(q.a) || !(q.a >= 0 && q.a < q.opts.length) || !q.exp || (q.type === 'tf' && q.opts.length !== 2)) throw new Error('bad objective: ' + q.id);
    } else if (q.type === 'blank') {
      if (!q.exp || !q.blanks?.length || q.q.split('____').length - 1 !== q.blanks.length ||
          q.blanks.some(blank => !blank.answers?.length || blank.answers.some(a => typeof a !== 'string' || !a.trim()))) {
        throw new Error('bad blank: ' + q.id);
      }
    } else if (q.type === 'calc') {
      if (typeof q.ans !== 'number' || !isFinite(q.ans)) throw new Error('bad calc ans: ' + q.id);
      if (!Array.isArray(q.sol) || !q.sol.length) throw new Error('calc sol missing: ' + q.id);
    } else if (q.type === 'derive' || q.type === 'comprehensive') {
      if (!Array.isArray(q.steps) || !q.steps.length || !Array.isArray(q.marks) || !q.marks.length) throw new Error('bad derive: ' + q.id);
    } else if (q.type === 'term' || q.type === 'short') {
      if (!Array.isArray(q.ans) || !q.ans.length || !Array.isArray(q.marks) || !q.marks.length) throw new Error('bad ' + q.type + ': ' + q.id);
    } else throw new Error('bad quiz type: ' + q.id);
    // validate all inline math in quiz texts
    const arr = x => Array.isArray(x) ? x : [];
    const texts = [q.q, ...arr(q.ans), ...arr(q.marks), ...arr(q.steps), ...arr(q.sol), q.exp || '', ...arr(q.opts), ...(q.blanks || []).map(blank => blank.answers[0])];
    for (const t of texts) {
      if (typeof t !== 'string') continue;
      const dollars = (t.match(/\$/g) || []).length;
      if (dollars % 2) { errors.push({ where: 'quiz ' + q.id, tex: t.slice(0, 80), msg: 'unbalanced $' }); continue; }
      let mm; const re = /\$([^$]+)\$/g;
      while ((mm = re.exec(t))) validate(mm[1], false, 'quiz ' + q.id);
    }
  }
}

const data = {
  meta: {
    title: '材料物理性能 · 四象实验室',
    builtAt: new Date().toISOString(),
    stats: { chapters: chapters.length, sections: nSec, subsections: nSub, formulas: formulas.length, terms: terms.length, figures: nFig, mathBlocks: mathCount, quiz: quizAll.length }
  },
  chapters, formulas, terms,
  quiz: quizAll
};

fs.writeFileSync(OUT, '/* auto-generated by _build/build_content.mjs — do not edit by hand */\nwindow.MPP_DATA = ' + JSON.stringify(data) + ';\n', 'utf8');

console.log('chapters', chapters.length, 'sections', nSec, 'subs', nSub, 'formulas', formulas.length, 'terms', terms.length, 'figures', nFig, 'uniqueFig', figSrcs.size);
console.log('fig missing:', missing.length, missing.slice(0, 10));
console.log('math checked:', mathCount, 'errors:', errors.length);
for (const e of errors.slice(0, 25)) console.log('  ERR', e.where, '|', e.tex, '|', e.msg);
console.log('data.js bytes:', fs.statSync(OUT).size);
if (missing.length || errors.length) process.exitCode = 1;
