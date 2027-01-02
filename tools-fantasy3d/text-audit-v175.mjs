#!/usr/bin/env node
/* v175 병렬 7 — 전 CSS 텍스트 외곽선(text-stroke) · 저대비 글씨 전수 스캐너
 * usage: node tools-fantasy3d/text-audit-v175.mjs [--json out.json] [root]
 * 정적 AST(경량) 파싱 — Playwright/Chromium 없이 31장 전수.
 */
import fs from 'node:fs';
import path from 'node:path';

const argvRest = process.argv.slice(2).filter((a, i, arr) => !a.startsWith('--') && !(arr[i - 1] === '--json'));
const root = argvRest[0] || path.resolve(process.cwd());

/* ── 1. 경량 CSS 파서 ───────────────────────────────────────────── */
export function parseCss(src) {
  /* 주석 제거(위치 보존: 개행 유지) */
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const rules = [];
  const stack = []; /* {type:'at'|'rule', prelude} */
  let i = 0, n = clean.length;
  let segStart = 0;
  let line = 1;
  const lineAt = (pos) => clean.slice(0, pos).split('\n').length;

  let buf = '';
  let depth = 0;
  let prelude = '';
  let startPos = 0;
  for (i = 0; i < n; i++) {
    const ch = clean[i];
    if (ch === '{') {
      const p = prelude.trim();
      if (p.startsWith('@')) {
        stack.push({ at: p, start: i });
      } else {
        /* rule body — 최상위 블록 스캔 */
        const start = i + 1;
        let d = 1, j = i + 1;
        while (j < n && d > 0) {
          const c = clean[j];
          if (c === '{') d++;
          else if (c === '}') d--;
          if (d === 0) break;
          j++;
        }
        const body = clean.slice(start, j);
        rules.push({
          at: stack.map((s) => s.at).join(' '),
          selector: p,
          body: body.trim(),
          line: lineAt(startPos),
          idx: rules.length,
          bodyStart: start,
          bodyEnd: j,
        });
        i = j;
      }
      prelude = '';
      startPos = i + 1;
      continue;
    }
    if (ch === '}') {
      stack.pop();
      prelude = '';
      startPos = i + 1;
      continue;
    }
    if (ch === ';' && prelude.trim().startsWith('@')) { prelude = ''; startPos = i + 1; continue; }
    if (!prelude.trim() && /\s/.test(ch)) { startPos = i + 1; continue; }
    prelude += ch;
  }
  return rules;
}

export function declsOf(body) {
  const out = [];
  /* 세미콜론 분리 (괄호 안 세미콜론 무시) */
  let d = 0, cur = '';
  for (const ch of body) {
    if (ch === '(') d++;
    else if (ch === ')') d = Math.max(0, d - 1);
    if (ch === ';' && d === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.map((s) => {
    const k = s.indexOf(':');
    if (k < 0) return null;
    const prop = s.slice(0, k).trim().toLowerCase();
    let val = s.slice(k + 1).trim();
    const imp = /!important\s*$/i.test(val);
    val = val.replace(/!\s*important\s*$/i, '').trim();
    return { prop, val, imp };
  }).filter(Boolean);
}

/* ── 2. 색 계산 유틸 ───────────────────────────────────────────── */
const NAMED = { white: '#ffffff', black: '#000000', red: '#ff0000', transparent: 'rgba(0,0,0,0)', ivory: '#fffff0', cream: '#fffdd0', gold: '#ffd700', yellow: '#ffff00' };
export function parseColor(v) {
  if (!v) return null;
  v = v.trim().toLowerCase();
  if (v === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (v === 'currentcolor' || v === 'inherit' || v === 'initial' || v === 'unset') return null;
  if (NAMED[v]) v = NAMED[v];
  let m = /^#([0-9a-f]{3,8})$/.exec(v);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (h.length === 4) h = h.split('').map((c) => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }
  m = /^rgba?\(([^)]+)\)$/.exec(v);
  if (m) {
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map((x) => x.trim());
    const num = (x) => x.endsWith('%') ? parseFloat(x) * 2.55 : parseFloat(x);
    if (p.length >= 3) return { r: Math.round(num(p[0])), g: Math.round(num(p[1])), b: Math.round(num(p[2])), a: p[3] !== undefined ? (p[3].endsWith('%') ? parseFloat(p[3]) / 100 : parseFloat(p[3])) : 1 };
  }
  m = /^hsla?\(([^)]+)\)$/.exec(v);
  if (m) {
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    return hslToRgb(p[0] / 360, p[1] / 100, p[2] / 100, p[3] !== undefined ? p[3] : 1);
  }
  return null;
}
function hslToRgb(h, s, l, a) {
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const hue2rgb = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1 / 3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255), a };
}
function comp(c, bg) { /* c over bg opaque */
  const a = c.a;
  return { r: c.r * a + bg.r * (1 - a), g: c.g * a + bg.g * (1 - a), b: c.b * a + bg.b * (1 - a), a: 1 };
}
function lum(c) {
  const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
export function contrast(a, b) {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
export function hexOf(c) { return '#' + [c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); }

/* CSS 색 추출(변수 제외) */
function colorsInValue(val) {
  const out = [];
  const re = /(rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}\b)/g;
  let m;
  while ((m = re.exec(val))) { const c = parseColor(m[1]); if (c) out.push({ raw: m[1], c }); }
  return out;
}

/* ── 3. 스캔 ───────────────────────────────────────────────────── */
export function scanDir(dir) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).sort();
  const result = {
    files,
    ruleCount: 0,
    strokes: [],      /* 활성 text-stroke > 0 */
    strokeZero: [],   /* text-stroke 0 (유지 재확인 카운트) */
    lowContrast: [],  /* 같은 규칙 내 배경·글씨 저대비 */
    lowAlphaText: [], /* 반투명 저알파 글씨 */
    blur: 0,          /* backdrop-filter: blur(...) 건수 */
  };
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const rules = parseCss(src);
    result.ruleCount += rules.length;
    for (const r of rules) {
      const ds = declsOf(r.body);
      const d = {};
      for (const x of ds) { (d[x.prop] ||= []).push(x); }
      const get = (p) => d[p] && d[p][d[p].length - 1];
      const all = (p) => d[p] || [];

      /* blur */
      for (const x of ds) if (x.prop === 'backdrop-filter' || x.prop === '-webkit-backdrop-filter') {
        if (/blur\(/i.test(x.val) && !/^none$/i.test(x.val)) result.blur++;
      }

      /* text-stroke */
      const ts = get('-webkit-text-stroke');
      const tsw = get('-webkit-text-stroke-width');
      let width = null, strokeRaw = null;
      if (ts) {
        strokeRaw = ts.val;
        if (/^(0|0px|none)$/i.test(ts.val.trim())) width = 0;
        else {
          const m = /(-?[\d.]+)\s*(px|em|rem|%)?/.exec(ts.val);
          if (m) width = parseFloat(m[1]) * (m[2] === 'em' || m[2] === 'rem' ? 16 : 1);
        }
      }
      if (tsw) {
        strokeRaw = (strokeRaw ? strokeRaw + ' | ' : '') + 'width:' + tsw.val;
        const m = /(-?[\d.]+)/.exec(tsw.val);
        if (m) width = parseFloat(m[1]);
      }
      if (width !== null) {
        const rec = {
          file: f, line: r.line, selector: r.selector, at: r.at,
          width, raw: strokeRaw, imp: !!(ts?.imp || tsw?.imp),
          color: get('color')?.val || null,
          paintOrder: get('paint-order')?.val || null,
          textShadow: get('text-shadow')?.val || null,
          bg: (get('background')?.val || get('background-color')?.val || null),
          fontSize: get('font-size')?.val || null,
          fontWeight: get('font-weight')?.val || null,
        };
        if (width > 0) result.strokes.push(rec); else result.strokeZero.push(rec);
      }

      /* 저대비: 같은 규칙에 color + background(-color) (그라데이션 포함) */
      const col = get('color');
      if (col && !col.val.includes('var(')) {
        const cc = parseColor(col.val);
        const bgv = get('background-color') || get('background');
        if (cc && bgv && !bgv.val.includes('var(')) {
          let bgColors = colorsInValue(bgv.val);
          /* background shorthand 첫 토큰이 색이 아니면 background-color 폴백 */
          if (!bgColors.length && get('background-color')) bgColors = colorsInValue(get('background-color').val);
          for (const { raw, c: bc } of bgColors) {
            if (bc.a === 0) continue; /* 투명 배경은 위 레이어 소관 */
            /* 반투명 오버레이(α<0.5)는 단독 판정 불가 — 아래 레이어 색을 알 수 없어 스킵 */
            if (bc.a < 0.5) continue;
            const effBgW = comp(bc, { r: 255, g: 255, b: 255, a: 1 });
            const effBgD = comp(bc, { r: 15, g: 23, b: 38, a: 1 });
            const effFgW = cc.a < 1 ? comp(cc, effBgW) : cc;
            const effFgD = cc.a < 1 ? comp(cc, effBgD) : cc;
            const c1 = contrast(effFgW, effBgW), c2 = contrast(effFgD, effBgD);
            /* α>=0.85 는 사실상 불투명 — 두 바탕 모두에서 대비 확인 */
            /* 0.5<=α<0.85 반투명 — 밝은 바탕·어두운 바탕 어느 쪽에서도 <4.5 일 때만 위험 */
            const definite = bc.a >= 0.85;
            const risky = definite ? Math.min(c1, c2) < 4.5 : (c1 < 4.5 && c2 < 4.5);
            if (risky) {
              const at = [];
              if (get('font-size')) at.push(get('font-size').val);
              if (get('font-weight')) at.push(get('font-weight').val);
              result.lowContrast.push({
                definite,
                file: f, line: r.line, selector: r.selector, at: r.at,
                color: col.val, bg: raw, bgDecl: bgv.val.slice(0, 120),
                contrastOnWhiteBase: +c1.toFixed(2), contrastOnDarkBase: +c2.toFixed(2),
                imp: { color: !!col.imp, bg: !!bgv.imp },
                bgAlpha: bc.a, fgAlpha: cc.a,
                fgHex: hexOf(cc), bgHex: hexOf(bc),
                disabled: /\[disabled\]|\.disabled|\.off\b|:disabled/i.test(r.selector),
                fontInfo: at.join(' '),
                textShadow: get('text-shadow')?.val || null,
              });
              break;
            }
          }
        }
        /* 매우 낮은 알파의 글씨(반투명) — 배경 위 잘 안 보임 */
        if (cc && cc.a > 0 && cc.a <= 0.45 && !(get('opacity'))) {
          result.lowAlphaText.push({ file: f, line: r.line, selector: r.selector, color: col.val, a: cc.a });
        }
      }
    }
  }
  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = scanDir(root);
  const jsonIdx = process.argv.indexOf('--json');
  if (jsonIdx > 0) fs.writeFileSync(process.argv[jsonIdx + 1], JSON.stringify(res, null, 1));
  console.log(`files=${res.files.length} rules=${res.ruleCount} stroke>0=${res.strokes.length} stroke0=${res.strokeZero.length} lowContrast=${res.lowContrast.length} lowAlpha=${res.lowAlphaText.length} blur=${res.blur}`);
  if (process.argv.includes('--list-stroke')) {
    for (const s of res.strokes) console.log(`[STROKE ${s.width}px${s.imp ? ' !' : ''}] ${s.file}:${s.line} ${s.selector.slice(0, 150)} :: ${s.raw} | color=${s.color} | shadow=${(s.textShadow || '').slice(0, 60)} | fs=${s.fontSize}`);
  }
  if (process.argv.includes('--list-contrast')) {
    for (const s of res.lowContrast) console.log(`[LOW ${s.definite ? 'DEF' : 'trn'} ${s.contrastOnWhiteBase}/${s.contrastOnDarkBase}${s.disabled ? ' disabled' : ''}] ${s.file}:${s.line} ${s.selector.slice(0, 130)} :: color=${s.color} bg=${s.bg} ${s.fontInfo}`);
  }
  if (process.argv.includes('--list-alpha')) {
    for (const s of res.lowAlphaText) console.log(`[ALPHA ${s.a}] ${s.file}:${s.line} ${s.selector.slice(0, 140)} :: color=${s.color}`);
  }
}
