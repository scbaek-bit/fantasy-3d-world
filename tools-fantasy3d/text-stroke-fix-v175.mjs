#!/usr/bin/env node
/* v175 병렬 7 — 전 CSS text-stroke 일괄 정리 코더모드
 *  · HUD/캡슐·작은 글씨(한글 획 뭉개짐) → -webkit-text-stroke: 0 + clean text-shadow
 *  · 3D 배경 위 플로팅 숫자 → stroke 0 + 0 2px 6px rgba(0,0,0,.55)
 *  · 큰 배너/타이틀 → stroke 0 + 0 2px 0 rgba(15,23,38,.85), 0 4px 14px rgba(0,0,0,.55)
 *  · 예외: #openingScr .pp-rim / .pp-wh — 라틴 로고 외곽선 전용 레이어(디자인 그대로 보존)
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseCss, declsOf } from './text-audit-v175.mjs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.resolve(__dirname, '..');
const DRY = process.argv.includes('--dry');

const SHADOW = {
  float: '0 2px 6px rgba(0,0,0,.55)',
  hud: '0 1px 2px rgba(0,0,0,.45)',
  banner: '0 2px 0 rgba(15,23,38,.85), 0 4px 14px rgba(0,0,0,.55)',
};

function classify(file, sel) {
  if (file === 'style-bundle-v134-143.css' && /#openingScr\s+\.pp-(rim|wh)\b/.test(sel)) return 'keep-logo';
  if (/\.mk-hearts\b/.test(sel)) return 'decor';
  if (/\.float3d\b|\.afx-float\b|#arcadeFloatLayer\b|\.m3-fl\b|\.mk-pop\b|\.aqfc\b|\.v105-lootpop\s+b\b/.test(sel)) return 'float';
  if (/banner|\.sv-evolved\b|\.svd-head\b|\.svc-title\b|\.avf-emblem\b|\.avf-stamp\b|\.v143-ult-name\b|\.v96-cut\b/.test(sel)) return 'banner';
  return 'hud';
}
function strokeWidthOf(ds) {
  let w = null;
  for (const d of ds) {
    if (d.prop === '-webkit-text-stroke') {
      if (/^(0|0px|none)$/i.test(d.val.trim())) w = 0; else { const m = /(-?[\d.]+)/.exec(d.val); if (m) w = parseFloat(m[1]); }
    }
    if (d.prop === '-webkit-text-stroke-width') { const m = /(-?[\d.]+)/.exec(d.val); if (m) w = parseFloat(m[1]); }
  }
  return w;
}
function fixDeclValue(body, prop, newVal) {
  /* 해당 prop 의 값만 교체 (important 유지) */
  const re = new RegExp(`(${prop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:)([^;}]*)`, 'g');
  return body.replace(re, (m, head, tail) => {
    const imp = /!\s*important\s*$/i.test(tail);
    return `${head} ${newVal}${imp ? ' !important' : ''}`;
  });
}

const files = fs.readdirSync(root).filter((f) => f.endsWith('.css')).sort();
const report = [];
for (const f of files) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const rules = parseCss(src);
  const edits = [];
  for (const r of rules) {
    const ds = declsOf(r.body);
    const w = strokeWidthOf(ds);
    if (w === null || w <= 0) continue;
    const cat = classify(f, r.selector);
    if (cat === 'keep-logo') { report.push({ f, line: r.line, sel: r.selector, cat, action: 'kept (logo)' }); continue; }
    let body = src.slice(r.bodyStart, r.bodyEnd);
    const before = body.trim();
    /* 1) stroke 0 */
    body = fixDeclValue(body, '-webkit-text-stroke-width', '0');
    body = fixDeclValue(body, '-webkit-text-stroke', '0');
    /* 2) paint-order normal */
    if (/(^|[;{\s])paint-order\s*:/.test(body)) body = fixDeclValue(body, 'paint-order', 'normal');
    /* 3) clean text-shadow */
    if (cat !== 'decor') {
      const sh = SHADOW[cat] || SHADOW.hud;
      if (/(^|[;{\s])text-shadow\s*:/.test(body)) body = fixDeclValue(body, 'text-shadow', sh);
      else {
        const multi = body.includes('\n');
        if (multi) {
          const indent = (/\n(\s*)\S/.exec(body) || [, '  '])[1] || '  ';
          body = body.replace(/\s*$/, '') + `\n${indent}text-shadow: ${sh};${body.match(/\s*$/)[0].includes('\n') ? '\n' : ''}`;
        } else body = body.replace(/\s*$/, '') + ` text-shadow: ${sh}; `;
      }
    }
    if (body !== src.slice(r.bodyStart, r.bodyEnd)) edits.push({ start: r.bodyStart, end: r.bodyEnd, body });
    report.push({ f, line: r.line, sel: r.selector.replace(/\s+/g, ' ').slice(0, 110), cat, w });
  }
  if (!edits.length || DRY) continue;
  let out = src;
  edits.sort((a, b) => b.start - a.start);
  for (const e of edits) out = out.slice(0, e.start) + e.body + out.slice(e.end);
  fs.writeFileSync(path.join(root, f), out);
}
for (const x of report) console.log(JSON.stringify(x));
console.log(`TOTAL active stroke rules seen: ${report.length}; kept: ${report.filter((x) => x.cat === 'keep-logo').length}; fixed: ${report.filter((x) => x.cat !== 'keep-logo').length}${DRY ? ' (DRY)' : ''}`);
