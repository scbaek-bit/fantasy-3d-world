#!/usr/bin/env node
/* v175 병렬 7 — 전 DOM 저대비 글씨 전수 스캔 (jsdom 매칭 + 자체 캐스케이드 + 조상 배경 합성)
 * index.html 정적 DOM 전체 + (옵션) 런타임 HUD 골격에서 "실제로 이기는" color / background 를 계산해
 * WCAG 명도 대비 < 4.5 텍스트 요소를 전부 뽑는다. */
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseColor, contrast } from './text-audit-v175.mjs';
import { buildSheet, computeFor, loadOrder } from './css-cascade-probe-v175.mjs';

process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
Module._initPaths();
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveVars(val, el, stack, depth = 0) {
  if (!val || !val.includes('var(') || depth > 5) return val;
  return val.replace(/var\(\s*(--[A-Za-z0-9_-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (m, name, fb) => {
    let cur = el;
    while (cur) {
      const w = stack.get(cur);
      if (w && w.has(name) && !(w.get(name).val || '').includes(name)) return resolveVars(w.get(name).val, cur, stack, depth + 1);
      cur = cur.parentElement;
    }
    return fb ? resolveVars(fb.trim(), el, stack, depth + 1) : '';
  });
}

function declBeats(a, b) { /* a 가 b 를 이기나 (같은 요소 안) */
  if (!b) return true;
  if (a.imp !== b.imp) return a.imp;
  const sa = a.r.spec, sb = b.r.spec;
  const c = (sa[0] - sb[0]) || (sa[1] - sb[1]) || (sa[2] - sb[2]);
  if (c !== 0) return c > 0;
  return a.r.order > b.r.order;
}

function bgOf(el, stack) {
  /* 조상으로 올라가며 불투명해질 때까지 배경 합성 (background 단축·background-color·background-image 경합 반영) */
  const layers = [];
  let cur = el;
  while (cur) {
    const w = stack.get(cur);
    if (w) {
      let c = null, raw = null;
      const bc = w.get('background-color'), bg = w.get('background'), bi = w.get('background-image');
      /* 색: background-color vs background 단축 중 승자 */
      const colorDecl = (() => {
        if (bc && bg) return declBeats(bc, bg) ? bc : bg;
        return bc || bg || null;
      })();
      if (colorDecl) {
        const v = resolveVars(colorDecl.val, cur, stack);
        const toks = v.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g) || [];
        for (const t of toks) { const p = parseColor(t); if (p && p.a > 0) { c = p; raw = t; break; } }
      }
      /* 이미지(그라디언트) 첫 색 — 색이 투명일 때만 */
      if (!c && bi && !/^none$/i.test((bi.val || '').trim())) {
        const v = resolveVars(bi.val, cur, stack);
        const toks = v.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g) || [];
        for (const t of toks) { const p = parseColor(t); if (p && p.a > 0) { c = p; raw = t; break; } }
      }
      if (c) layers.push(c);
    }
    cur = cur.parentElement;
  }
  let base = { r: 255, g: 255, b: 255, a: 1 };
  /* layers[0]=가장 안쪽 → 바깥쪽. 먼저 바깥에서부터 불투명 배경을 찾아 바탕으로 깔고, 그 위에 안쪽 레이어를 차례로 합성 */
  let k = layers.length - 1;
  while (k >= 0 && layers[k].a < 0.98) {
    const c = layers[k];
    base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 };
    k--;
  }
  if (k >= 0) base = { r: layers[k].r, g: layers[k].g, b: layers[k].b, a: 1 };
  for (let j = k - 1; j >= 0; j--) {
    const c = layers[j];
    base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 };
  }
  return base;
}

function hasOwnText(el) {
  for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim().length) return true;
  return false;
}

function scanDom(rootNode, window, sheet, label, includeHidden = false) {
  const isDoc = !!rootNode.documentElement;
  const top = isDoc ? rootNode.documentElement : rootNode;
  const all = isDoc ? [top, ...top.querySelectorAll('*')] : [top, ...top.querySelectorAll('*')];
  const stack = new Map();
  /* 부분 스캔(런타임 HUD) 시에도 body/html 조상 변수·배경을 알 수 있게 */
  for (let a = top.parentElement; a; a = a.parentElement) {
    try { stack.set(a, computeFor(sheet, window, a)); } catch (e) { }
  }
  for (const el of all) {
    if (/^(SCRIPT|STYLE|LINK|META|TITLE|HEAD|BR)$/.test(el.tagName)) continue;
    try { stack.set(el, computeFor(sheet, window, el)); } catch (e) { }
  }
  const findings = [];
  let scanned = 0, checked = 0;
  for (const el of all) {
    if (!hasOwnText(el)) continue;
    const w = stack.get(el); if (!w) continue;
    scanned++;
    if (!includeHidden) {
      let vis = true, cur = el;
      while (cur) {
        const ww = stack.get(cur);
        if (ww) {
          const d = ww.get('display'), v = ww.get('visibility');
          if (d && /^none$/i.test((d.val || '').trim())) { vis = false; break; }
          if (v && /^(hidden|collapse)$/i.test((v.val || '').trim())) { vis = false; break; }
        }
        cur = cur.parentElement;
      }
      if (!vis) continue;
    }
    const cw = w.get('color');
    if (!cw) continue;
    const cv = resolveVars(cw.val, el, stack).trim();
    if (!cv || /^(inherit|currentcolor|transparent)$/i.test(cv)) continue;
    const cc = parseColor(cv.split(/\s+/)[0]) || parseColor(cv);
    if (!cc) continue;
    if (!includeHidden) {
      const op = w.get('opacity');
      if (op && parseFloat(op.val) < 0.999) continue;
    }
    const bg = bgOf(el, stack);
    checked++;
    const eff = cc.a < 1 ? { r: cc.r * cc.a + bg.r * (1 - cc.a), g: cc.g * cc.a + bg.g * (1 - cc.a), b: cc.b * cc.a + bg.b * (1 - cc.a), a: 1 } : cc;
    const c = contrast(eff, bg);
    if (c < 4.5) {
      const fs = w.get('font-size')?.val || '';
      const fw = w.get('font-weight')?.val || '';
      const sz = parseFloat(fs) || 14;
      const bold = /^(700|800|900|bold)$/i.test((fw || '').trim());
      /* 대형 텍스트(≥24px 또는 ≥18.66px bold)는 WCAG 3:1 기준 */
      const large = sz >= 24 || (sz >= 18.66 && bold);
      if (large && c >= 3.0) continue;
      const id = el.id ? '#' + el.id : '';
      const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
      const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue.trim()).join(' ').slice(0, 24);
      findings.push({
        dom: label, el: el.tagName.toLowerCase() + id + cls, text: txt,
        contrast: +c.toFixed(2), color: cv, bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`,
        colorSrc: `${cw.r.file}:${cw.r.line}`, fs, fw,
        disabled: el.hasAttribute('disabled') || /\b(is-off|off|disabled)\b/.test((el.className || '') + ''),
      });
    }
  }
  if (process.env.CDBG) console.log(`[scan ${label}] all=${all.length} ownText=${scanned} checked=${checked} low=${findings.length}`);
  return findings;
}

const root = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.resolve(__dirname, '..');
const sheet = buildSheet(root);
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<link[^>]*rel="stylesheet"[^>]*>/gi, '');
const dom = new JSDOM(html, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
const { window } = dom;
const doc = window.document;
doc.body.classList.add('mode-field');
const INCLUDE_HIDDEN = process.argv.includes('--all');
const staticFindings = scanDom(doc, window, sheet, 'index.html', INCLUDE_HIDDEN);

/* 런타임 HUD 골격 (게임 5종 + 카페) */
const ap = doc.getElementById('arcadePlay');
const games = ['match3', 'rush', 'survival', 'tileking', 'aqua'];
const runtime = [];
for (const g of games) {
  doc.body.className = 'mode-arcade';
  ap.className = 'v59'; ap.setAttribute('data-game', g);
  ap.innerHTML = `
  <div id="v59Hud" class="v59-hud on" data-game="${g}">
    <i class="v59-bar"><b></b></i>
    <span class="v59-lv">S.1</span>
    <div class="v59-chips"><span class="v59-chip"><em>처치</em><b>12%</b></span><span class="v59-chip"><em>분대</em><b>×2</b></span></div>
    <div class="v59-center"><b>이동 35</b><b class="low">00:05</b><span>1단계 · 목표</span></div>
    <button class="v59-back"><svg></svg></button>
    <div class="v59-slots"><span class="v59-slot buff"><b>성장</b><i class="v59-slot-lv">Lv.1</i></span><span class="v59-slot wpill"><b>기본 연사</b></span><span class="m3-goal"><b>3</b><small>/ 8</small></span></div>
  </div>`;
  runtime.push(...scanDom(ap, window, sheet, `hud:${g}`, INCLUDE_HIDDEN));
}
const all = [...staticFindings, ...runtime];
all.sort((a, b) => a.contrast - b.contrast);
const seen = new Set(); const uniq = [];
for (const f of all) { const k = f.dom + '|' + f.el + '|' + f.color + '|' + f.bg; if (seen.has(k)) continue; seen.add(k); uniq.push(f); }
const ji = process.argv.indexOf('--json');
if (ji > 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify(uniq, null, 1));
console.log(`low-contrast elements: ${uniq.length} (static ${staticFindings.length}, runtime ${runtime.length})`);
for (const f of uniq) console.log(`[${f.contrast}${f.disabled ? ' dis' : ''}] ${f.dom} ${f.el} "${f.text}" :: color ${f.color} on ${f.bg} (${f.colorSrc}) ${f.fs}/${f.fw}`);
