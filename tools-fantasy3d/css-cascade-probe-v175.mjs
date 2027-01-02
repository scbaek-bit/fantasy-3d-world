#!/usr/bin/env node
/* v175 병렬 7 — jsdom 매칭 + 자체 캐스케이드 해석기 (특이도·!important·로드순 정확)
 * 브라우저 없이 "이 요소에 실제로 이기는 규칙"을 계산해 색·외곽선·그림자·대비를 판정한다. */
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseCss, declsOf, parseColor, contrast } from './text-audit-v175.mjs';

process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
Module._initPaths();
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function loadOrder(dir) {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const statics = [];
  const re = /<link[^>]+rel="stylesheet"[^>]+href="([^"?#]+\.css)/g;
  let m;
  while ((m = re.exec(html))) statics.push(path.basename(m[1]));
  const all = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).sort();
  const dyn = all.filter((f) => !statics.includes(f)).sort((a, b) => {
    const va = parseFloat((/(\d{2,4})/.exec(a) || [0, 0])[1]);
    const vb = parseFloat((/(\d{2,4})/.exec(b) || [0, 0])[1]);
    return va - vb || a.localeCompare(b);
  });
  return [...statics.filter((f) => all.includes(f)), ...dyn];
}

export function specificity(sel) {
  let s = sel.replace(/:is\(([^()]*)\)/g, (_, args) => args.split(',').map((x) => x.trim()).sort((x, y) => {
    const X = specificity(x), Y = specificity(y); return (Y[0] + Y[1] + Y[2]) - (X[0] + X[1] + X[2]);
  })[0] || '');
  s = s.replace(/:not\(([^()]*)\)/g, (_, args) => args.split(',').map((x) => x.trim()).sort((x, y) => {
    const X = specificity(x), Y = specificity(y); return (Y[0] + Y[1] + Y[2]) - (X[0] + X[1] + X[2]);
  })[0] || '');
  s = s.replace(/:where\([^()]*\)/g, '');
  const a = (s.match(/#[A-Za-z0-9_-]+/g) || []).length;
  const stripped = s.replace(/#[A-Za-z0-9_-]+/g, '');
  const b = (stripped.match(/\.[A-Za-z0-9_-]+/g) || []).length
    + (stripped.match(/\[[^\]]+\]/g) || []).length
    + (stripped.match(/:(?!:)[A-Za-z-]+/g) || []).length;
  const s2 = stripped.replace(/\.[A-Za-z0-9_-]+/g, ' ').replace(/\[[^\]]+\]/g, ' ').replace(/::?[A-Za-z-]+(\([^)]*\))?/g, ' ')
    .replace(/[>+~*]/g, ' ').replace(/[(),]/g, ' ');
  const c = s2.split(/\s+/).filter((t) => /^[a-zA-Z][a-zA-Z0-9-]*$/.test(t)).length;
  return [a, b, c];
}
function cmpSpec(x, y) { return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }
export function splitSel(head) {
  const parts = []; let depth = 0, cur = '';
  for (const ch of head) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts.filter(Boolean);
}

/* @media 중 폭·방향 의존은 jsdom 레이아웃이 없어 판정 불가 → 제외 (all / prefers-reduced-motion 제외) */
function mediaUsable(at) {
  if (!at) return true;
  if (/prefers-reduced-motion|prefers-color-scheme|hover|pointer|print/i.test(at)) return false;
  return true;
}

export function buildSheet(dir) {
  const order = loadOrder(dir);
  const rules = [];
  let ord = 0;
  for (const f of order) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const r of parseCss(src)) {
      if (!mediaUsable(r.at)) continue;
      if (r.selector.startsWith('@') || /^(\d+%|from|to)\b/.test(r.selector.replace(/\s+/g, ' '))) continue;
      const ds = declsOf(r.body);
      if (!ds.length) continue;
      for (const sel of splitSel(r.selector)) {
      if (/::?(before|after|placeholder|selection|first-line|first-letter|marker)/.test(sel)) continue; /* 의사요소 제외 */
      if (/[*]/.test(sel) && /\{[^}]*\}\s*$/.test(sel)) continue;
      rules.push({ file: f, line: r.line, sel, spec: specificity(sel), order: ++ord, decls: ds, at: r.at });
      }
    }
  }
  return { order, rules };
}

export function buildIndex(sheet) {
  if (sheet.index) return sheet.index;
  const idx = new Map();
  const add = (k, r) => { if (!idx.has(k)) idx.set(k, []); idx.get(k).push(r); };
  for (const r of sheet.rules) {
    /* 가장 오른쪽 복합 선택자에서 태그·#id·.class 토큰 추출 */
    const tail = r.sel.replace(/\s*[>+~]\s*/g, ' ').trim().split(/\s+(?![^(]*\))/).pop() || '';
    const toks = new Set();
    const tag = /^([a-zA-Z][a-zA-Z0-9-]*)/.exec(tail);
    if (tag) toks.add(tag[1].toLowerCase());
    for (const m of tail.matchAll(/#([A-Za-z0-9_-]+)/g)) toks.add('#' + m[1]);
    for (const m of tail.matchAll(/\.([A-Za-z0-9_-]+)/g)) toks.add('.' + m[1].split(':')[0]);
    if (!toks.size) toks.add('*');
    for (const t of toks) add(t, r);
  }
  sheet.index = idx;
  return idx;
}
export function computeFor(sheet, window, el) {
  const winners = new Map();
  const idx = buildIndex(sheet);
  const cand = new Set();
  const tag = (el.tagName || '').toLowerCase();
  for (const r of idx.get(tag) || []) cand.add(r);
  for (const r of idx.get('*') || []) cand.add(r);
  if (el.id) for (const r of idx.get('#' + el.id) || []) cand.add(r);
  for (const c of el.classList || []) for (const r of idx.get('.' + c) || []) cand.add(r);
  for (const r of cand) {
    let match = false;
    try { match = el.matches(r.sel); } catch (e) { match = false; }
    if (!match) continue;
    for (const d of r.decls) {
      const key = d.prop;
      const cur = winners.get(key);
      const candD = { ...d, r };
      if (!cur) { winners.set(key, candD); continue; }
      const beat = candD.imp !== cur.imp ? candD.imp : (cmpSpec(r.spec, cur.r.spec) !== 0 ? cmpSpec(r.spec, cur.r.spec) > 0 : r.order > cur.r.order);
      if (beat) winners.set(key, candD);
    }
  }
  return winners;
}
export function styleSummary(winners) {
  const g = (p) => winners.get(p) || null;
  const src = (p) => { const x = winners.get(p); return x ? `${x.r.file}:${x.r.line}` : null; };
  const strokeW = g('-webkit-text-stroke-width') || g('-webkit-text-stroke');
  return {
    color: g('color')?.val || null, colorSrc: src('color'),
    bg: g('background-color')?.val || null, bgSrc: src('background-color'),
    bgImg: g('background-image')?.val || null, bgImgSrc: src('background-image'),
    stroke: strokeW ? `${strokeW.val}${strokeW.imp ? ' !' : ''}` : null, strokeSrc: src('-webkit-text-stroke-width') || src('-webkit-text-stroke'),
    shadow: (g('text-shadow')?.val || null), shadowSrc: src('text-shadow'),
    fw: g('font-weight')?.val || null, fs: g('font-size')?.val || null,
  };
}

/* ── CLI: 게임 4종 HUD 스냅샷 ───────────────────────────────────── */
if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.argv[2] || path.resolve(__dirname, '..');
  const sheet = buildSheet(root);
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<link[^>]*rel="stylesheet"[^>]*>/gi, '');
  const dom = new JSDOM(html, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const { window } = dom;
  const doc = window.document;
  const ap = doc.getElementById('arcadePlay');
  const mk = (g) => `
    <div id="v59Hud" class="v59-hud on" data-game="${g}">
      <i class="v59-bar"><b></b></i>
      <span class="v59-lv" id="v59Lv">S.1</span>
      <div class="v59-chips"><span class="v59-chip"><em>처치</em><b>3</b></span></div>
      <div class="v59-center"><b id="v59Big">이동 35</b><b class="low" id="v59Low">00:05</b><span id="v59Sub">1단계</span></div>
      <div class="v59-slots"><span class="v59-slot buff"><b>성장</b><i class="v59-slot-lv">Lv.1</i></span><span class="v59-slot wpill"><b>기본 연사</b></span></div>
    </div>
    <div id="arcadeFloatLayer"><span class="af-big">+120</span></div>
    <div id="emoteLayer"><span class="float3d crit">치명타!</span></div>`;
  const res = {};
  for (const g of ['match3', 'rush', 'survival', 'tileking', 'aqua']) {
    doc.body.className = 'mode-arcade';
    ap.className = 'v59';
    ap.setAttribute('data-game', g);
    ap.innerHTML = mk(g);
    const out = {};
    const targets = {
      'center pill': ap.querySelector('.v59-center'),
      'center b': ap.querySelector('.v59-center b:not(.low)'),
      'center b.low': ap.querySelector('.v59-center b.low'),
      'center span': ap.querySelector('.v59-center span'),
      'v59-lv': ap.querySelector('.v59-lv'),
      'chip b': ap.querySelector('.v59-chip b'),
      'slot-lv': ap.querySelector('.v59-slot-lv'),
      'float span': ap.querySelector('#arcadeFloatLayer span'),
      'float3d crit': ap.querySelector('#emoteLayer .float3d.crit'),
    };
    for (const [k, el] of Object.entries(targets)) {
      if (!el) continue;
      out[k] = styleSummary(computeFor(sheet, window, el));
    }
    res[g] = out;
  }
  console.log(JSON.stringify(res, null, 1));
}
