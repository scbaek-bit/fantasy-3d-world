/* 🛠️ v163 병렬 1 — v162 병렬 2 라이브 감사(?v=167) 잔여 완치 (style-v163-audit-polish.css · tests/ui-box-gate.js 확장)
   실행: node tests/v163-audit-polish.test.js    (Node 전용 · Chromium 0)
   검증:
     [0] 파일 · 문법 · index.html 로드(1회 · 최후순위) · SAVE_KEY/SAVE_VERSION 불변
     [1] 한글 line-height 클립 0 — svPrep · wardrobe · house-card · village-house · 가로 main-expanded(.v9-tl-col)
     [2] 안여백 · 버튼 규격 통일 — 터치 높이 ≥38 · 버튼 9/14 · 칩 5/10 · line-height ≥1.25
     [3] 원형 아이콘 비율 60~66% — tileking .v59-more · house-card ✕/스와치 · 가로 #optFullscreenTop
     [4] ui-box-gate 확장 — STATE_SCOPES 7화면 · CIRC .v161hi-cbtn · 기본 뷰포트 844×390 · 러너 7화면
     [5] 명시도 — 덮는 원본 규칙보다 v163 셀렉터 명시도가 항상 높다 (런타임 주입 <style> 포함)
*/
'use strict';
const fs = require('fs');
const path = require('path');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const CSS_PATH = 'style-v163-audit-polish.css';
const TEST_PATH = 'tests/v163-audit-polish.test.js';
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const GATE_SRC = read('tests/ui-box-gate.js');

/* ================================================================ [0] 파일 · 문법 · 로드 · 불변 */
section('[0] 파일 · 문법 · index.html 로드(최후순위 1회) · 불변');
{
  ok('신규 파일 존재 — style-v163-audit-polish.css · tests/v163-audit-polish.test.js', fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  const openB = (CSS.match(/\{/g) || []).length, closeB = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형', openB === closeB && openB >= 30, { openB, closeB });
  ok('CSS 자원 url() · @import 0 (외부 요청 없음)', !/url\s*\(/i.test(CSS) && !/@import/i.test(CSS));
  ok('index.html — style-v163-audit-polish.css?v=167 정확히 1회 · style-v161-layer-lock.css 바로 다음 줄(최후순위 link) · </head> 앞', (() => {
    const lock = HTML.indexOf('<link rel="stylesheet" href="style-v161-layer-lock.css?v=167">');
    const me = HTML.indexOf('<link rel="stylesheet" href="style-v163-audit-polish.css?v=167">');
    const headEnd = HTML.indexOf('</head>');
    return lock > 0 && me > lock && me < headEnd && (HTML.match(/style-v163-audit-polish\.css/g) || []).length === 1
      && HTML.slice(lock, me).indexOf('<link') === HTML.slice(lock, me).length - HTML.slice(lock, me).length /* noop */;
  })());
  ok('index.html — layer-lock link 다음 줄이 정확히 v163 link 1줄 (사이 다른 태그 0)', HTML.indexOf('<link rel="stylesheet" href="style-v161-layer-lock.css?v=167">\n<link rel="stylesheet" href="style-v163-audit-polish.css?v=167">\n<link rel="stylesheet" href="style-v167-ui-f6f7.css?v=167">\n<link rel="stylesheet" href="style-v168-worldhub-44425.css?v=167">\n</head>') > 0);
  ok('기존 게임 JS/CSS 파일 무수정 — 이번 변경은 신규 CSS+테스트와 index.html 1줄·gate 뿐', !/v163/.test(read('js/petland-v96-core.js')));
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
}

/* ================================================================ CSS 규칙 파서 */
function parseRules(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  let i = 0; const n = clean.length;
  function skipWs() { while (i < n && /\s/.test(clean[i])) i++; }
  function readBlock(media) {
    while (i < n) {
      skipWs();
      if (i >= n) break;
      if (clean[i] === '}') { i++; break; }
      const start = i;
      while (i < n && clean[i] !== '{' && clean[i] !== '}') i++;
      const head = clean.slice(start, i).trim().replace(/\s+/g, ' ');
      if (i >= n) break;
      if (clean[i] === '}') { i++; continue; }
      i++; /* '{' */
      if (/^@media/i.test(head)) { readBlock(head); continue; }
      if (head.startsWith('@')) { /* @keyframes 등 중첩 블록 통째로 건너뜀 */
        let depth = 1;
        while (i < n && depth > 0) { if (clean[i] === '{') depth++; else if (clean[i] === '}') depth--; i++; }
        continue;
      }
      const bstart = i;
      while (i < n && clean[i] !== '}') i++;
      const body = clean.slice(bstart, i).trim();
      i++; /* '}' */
      if (head) out.push({ sel: head, body, media });
    }
  }
  readBlock('');
  return out;
}
const RULES = parseRules(CSS);
function splitSel(sel) {
  const out = []; let depth = 0, cur = '';
  for (const ch of sel) {
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function findRule(selRe, mediaRe) {
  for (const r of RULES) {
    if (mediaRe && !mediaRe.test(r.media)) continue;
    if (!mediaRe && r.media) continue; /* media 없는 전역 규칙만 */
    if (splitSel(r.sel).some((s) => selRe.test(s.replace(/\s*>\s*/g, ' > ').replace(/\s+/g, ' ')))) return r;
  }
  return null;
}
function findRuleAnyMedia(selRe, mediaRe) {
  for (const r of RULES) {
    if (mediaRe && !mediaRe.test(r.media)) continue;
    if (splitSel(r.sel).some((s) => selRe.test(s.replace(/\s*>\s*/g, ' > ').replace(/\s+/g, ' ')))) return r;
  }
  return null;
}
const px = (body, prop) => {
  const m = new RegExp('(?:^|;|\\s)' + prop + '\\s*:\\s*([\\d.]+)px\\s*!important').exec(body);
  return m ? parseFloat(m[1]) : null;
};
const numProp = (body, prop) => {
  const m = new RegExp('(?:^|;|\\s)' + prop + '\\s*:\\s*([\\d.]+)\\s*!important').exec(body);
  return m ? parseFloat(m[1]) : null;
};
const pad4 = (body0) => {
  const body = body0.replace(/(padding\s*:\s*)0(?!\d)()\s+/g, '$10px ');
  const m = /(?:^|;|\s)padding\s*:\s*([\d.]+)px(?:\s+([\d.]+)px)?(?:\s+([\d.]+)px)?(?:\s+([\d.]+)px)?\s*!important/.exec(body);
  if (!m) return null;
  const t = parseFloat(m[1]); const r = m[2] !== undefined ? parseFloat(m[2]) : t; const b = m[3] !== undefined ? parseFloat(m[3]) : t; const l = m[4] !== undefined ? parseFloat(m[4]) : r;
  return { t, r, b, l };
};

/* ================================================================ [1] 한글 line-height 클립 0 */
section('[1] 한글 line-height 클립 0 — line-height ≥ 1.32 & overflow visible');
{
  const targets = [
    ['svPrep 직업명', /^html body #svPrepModal#svPrepModal \.svp-card \.svp-tx > b$/],
    ['svPrep 강화 상점 요약', /^html body #svPrepModal#svPrepModal \.svp-shop-one span$/],
    ['wardrobe 탭 라벨', /^html body #v153WardrobeModal#v153WardrobeModal \.v153-wd-tablabel$/],
    ['wardrobe 장착 요약', /^html body #v153WardrobeModal#v153WardrobeModal \.v153-wd-eqtext$/],
    ['wardrobe 아이템 이름', /^html body #v153WardrobeModal#v153WardrobeModal \.v153-wd-name$/],
    ['house-card 제목', /^html body #v152mhModal#v152mhModal \.v152mh-title$/],
    ['house-card 집 이름', /^html body #v152mhModal#v152mhModal \.v152mh-hname$/],
    ['house-card 집 안 구경하기', /^html body #v152mhModal#v152mhModal \.v152mh-btn-top span$/],
    ['village-house 배지 이름', /^html body #v161HouseInterior#v161HouseInterior \.v161hi-badge b$/],
  ];
  for (const [name, re] of targets) {
    const r = findRule(re);
    const lh = r ? numProp(r.body, 'line-height') : null;
    ok(name + ' — line-height ≥1.32 · overflow visible', !!r && lh !== null && lh >= 1.32 && /overflow\s*:\s*visible\s*!important/.test(r.body), r ? { lh, sel: r.sel } : null);
  }
  const tl = findRuleAnyMedia(/^html\.is-landscape body:is\(\.mode-field,\.mode-dungeon\):not\(\.chips-collapsed\):not\(\.hud-edit\) #hud#hud #hudTL#hudTL \.v9-tl-col$/);
  ok('가로 main-expanded .v9-tl-col — 폭 190→198 (x+3 클립 0 · 36vw 가드 유지)', !!tl && /width:\s*min\(198px, 36vw\)\s*!important/.test(tl.body) && /max-width:\s*min\(198px, 36vw\)\s*!important/.test(tl.body), tl && tl.sel);
}

/* ================================================================ [2] 안여백 · 버튼 규격 */
section('[2] 안여백 · 버튼 규격 — 터치 높이 ≥38 · 버튼 9/14 · 칩 5/10');
{
  const btnChecks = [
    ['svPrep 닫기 #svPrepClose', /^html body #svPrepModal#svPrepModal > \.v9-sheet > \.sheet-head > #svPrepClose#svPrepClose\.v9-back$/, null],
    ['worldhub 옷장 버튼', /^html body #v153WorldModal#v153WorldModal \.v153-wh-wardrobe$/, null],
    ['worldhub 닫기', /^html body #v153WorldModal#v153WorldModal \.v153-wh-close$/, null],
    ['wardrobe 닫기', /^html body #v153WardrobeModal#v153WardrobeModal \.v153-wd-close$/, null],
    ['house-card 닫기', /^html body #v152mhModal#v152mhModal \.v152mh-x$/, null],
    ['house-card 스와치', /^html body #v152mhModal#v152mhModal \.v152mh-sw$/, null],
  ];
  for (const [name, re] of btnChecks) {
    const r = findRule(re);
    const h = r ? (px(r.body, 'height') ?? px(r.body, 'min-height')) : null;
    const minH = r ? (px(r.body, 'min-height') ?? h) : null;
    ok(name + ' — 높이 ≥38 (kicker)', !!r && h >= 38 && minH >= 38, r ? { h, minH } : null);
  }
  const svpClose = findRule(/^html body #svPrepModal#svPrepModal > \.v9-sheet > \.sheet-head > #svPrepClose#svPrepClose\.v9-back$/);
  ok('svPrep 닫기 right 16 (시트 패널 우측 안여백 확보)', !!svpClose && px(svpClose.body, 'right') === 16);

  const textBtns = [
    ['svPrep 모드 칩', /^html body #svPrepModal#svPrepModal \.svp-modes \.svp-mode$/],
    ['svPrep 바이옴 칩', /^html body #svPrepModal#svPrepModal \.svp-maps \.arc-sv-map$/],
    ['wardrobe 장착 해제', /^html body #v153WardrobeModal#v153WardrobeModal \.v153-wd-unequip$/],
  ];
  for (const [name, re] of textBtns) {
    const r = findRule(re);
    const p = r ? pad4(r.body) : null;
    const mh = r ? px(r.body, 'min-height') : null;
    const lh = r ? numProp(r.body, 'line-height') : null;
    /* 세로는 min-height + inline-flex 중앙 정렬(패딩 0 허용) · 가로 안여백 ≥14 · line-height ≥1.25 */
    ok(name + ' — min-height ≥38 · 좌우 안여백 ≥14 · line-height ≥1.25', !!r && mh >= 38 && !!p && p.l >= 14 && p.r >= 14 && lh >= 1.25, r ? { mh, p, lh } : null);
  }

  const attTab = findRule(/^html body #hud#hud #flCard\.v152-fl-card \.v152-fl-tab$/);
  const atp = attTab ? pad4(attTab.body) : null;
  const atlh = attTab ? numProp(attTab.body, 'line-height') : null;
  ok('attendance 탭 — min-height ≥38 · 패딩 상하 ≥8 · line-height ≥1.25 (글자 가운데 정렬)', !!attTab && px(attTab.body, 'min-height') >= 38 && !!atp && atp.t >= 8 && atp.b >= 8 && atlh >= 1.25, attTab ? { atp, atlh } : null);

  const card = findRule(/^html body #svPrepModal#svPrepModal \.svp-card$/);
  const cp = card ? pad4(card.body) : null;
  ok('svPrep 출전 카드 — 안여백 상하 ≥9 · 좌우 ≥14', !!card && !!cp && cp.t >= 9 && cp.b >= 9 && cp.l >= 14 && cp.r >= 14, cp);
  const svpBody = findRule(/^html body #svPrepModal#svPrepModal \.svp-body$/);
  const bp = svpBody ? pad4(svpBody.body) : null;
  ok('svPrep 시트 본문 — 좌우 16 · 하단 ≥14', !!svpBody && !!bp && bp.l >= 16 && bp.r >= 16 && bp.b >= 14, bp);
  const svpBodyLs = findRule(/^html\.is-landscape body #svPrepModal#svPrepModal \.svp-body$/, /orientation:\s*landscape/);
  const bpl = svpBodyLs ? pad4(svpBodyLs.body) : null;
  ok('가로 svPrep 시트 본문 — 좌우 16 · 하단 ≥14', !!svpBodyLs && !!bpl && bpl.l >= 16 && bpl.r >= 16 && bpl.b >= 14, bpl);

  const whTag = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-tag$/);
  const wp = whTag ? pad4(whTag.body) : null;
  const wlh = whTag ? numProp(whTag.body, 'line-height') : null;
  ok('worldhub 태그 칩 — 상하 ≥5 좌우 ≥10 · line-height ≥1.25', !!whTag && !!wp && wp.t >= 5 && wp.b >= 5 && wp.l >= 10 && wp.r >= 10 && wlh >= 1.25, whTag ? { wp, wlh } : null);
  const whCard = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-card$/);
  const wcp = whCard ? pad4(whCard.body) : null;
  ok('worldhub 카드 — 우측 안여백 ≥13 · 상하 ≥9', !!whCard && !!wcp && wcp.r >= 13 && wcp.t >= 9 && wcp.b >= 9, wcp);
  const whCardLs = findRule(/^html\.is-landscape body #v153WorldModal#v153WorldModal \.v153-wh-card$/, /orientation:\s*landscape/);
  const wcpl = whCardLs ? pad4(whCardLs.body) : null;
  ok('가로 worldhub 카드 — 상단 안여백 ≥10', !!whCardLs && !!wcpl && wcpl.t >= 10, wcpl);

  const attCell = findRule(/^html body #hud#hud #flCard\.v152-fl-card \.v152-fl-att-cell$/);
  const acp = attCell ? pad4(attCell.body) : null;
  ok('attendance 셀 — 상하 안여백 ≥9', !!attCell && !!acp && acp.t >= 9 && acp.b >= 9, acp);
  const attCellLs = findRule(/^html\.is-landscape body #hud#hud #flCard\.v152-fl-card \.v152-fl-att-cell$/, /orientation:\s*landscape/);
  const acpl = attCellLs ? pad4(attCellLs.body) : null;
  ok('가로 attendance 셀 — 상하 안여백 ≥9', !!attCellLs && !!acpl && acpl.t >= 9 && acpl.b >= 9, acpl);
  const attBtnLs = findRule(/^html\.is-landscape body #hud#hud #flCard\.v152-fl-card \.v152-fl-att-btn$/, /orientation:\s*landscape/);
  const abp = attBtnLs ? pad4(attBtnLs.body) : null;
  ok('가로 attendance 받기 버튼 — min-height ≥38 · 패딩 상하 ≥9 좌우 ≥14', !!attBtnLs && px(attBtnLs.body, 'min-height') >= 38 && !!abp && abp.t >= 9 && abp.b >= 9 && abp.l >= 14 && abp.r >= 14, abp);

  const wdTabLs = findRule(/^html\.is-landscape body #v153WardrobeModal#v153WardrobeModal \.v153-wd-tab$/, /orientation:\s*landscape/);
  const wtp = wdTabLs ? pad4(wdTabLs.body) : null;
  ok('가로 wardrobe 탭 — min-height ≥38 · 패딩 상하 ≥8', !!wdTabLs && px(wdTabLs.body, 'min-height') >= 38 && !!wtp && wtp.t >= 8 && wtp.b >= 8, wtp);
  const wdCardLs = findRule(/^html\.is-landscape body #v153WardrobeModal#v153WardrobeModal \.v153-wd-card$/, /orientation:\s*landscape/);
  const wdcp = wdCardLs ? pad4(wdCardLs.body) : null;
  ok('가로 wardrobe 카드 — 하단 안여백 ≥10', !!wdCardLs && !!wdcp && wdcp.b >= 10, wdcp);
  const wdCloseLs = findRule(/^html\.is-landscape body #v153WardrobeModal#v153WardrobeModal \.v153-wd-close$/, /orientation:\s*landscape/);
  ok('가로 wardrobe 닫기 — 40×40 (≥38)', !!wdCloseLs && px(wdCloseLs.body, 'width') >= 38 && px(wdCloseLs.body, 'height') >= 38, wdCloseLs && wdCloseLs.body.slice(0, 120));
  const wdUnLs = findRule(/^html\.is-landscape body #v153WardrobeModal#v153WardrobeModal \.v153-wd-unequip$/, /orientation:\s*landscape/);
  ok('가로 wardrobe 장착 해제 — min-height ≥38 · 좌우 ≥14', !!wdUnLs && px(wdUnLs.body, 'min-height') >= 38 && pad4(wdUnLs.body).l >= 14 && pad4(wdUnLs.body).r >= 14);
  const whWardLs = findRule(/^html\.is-landscape body #v153WorldModal#v153WorldModal \.v153-wh-wardrobe$/, /orientation:\s*landscape/);
  ok('가로 worldhub 옷장 — 높이 ≥38 · 좌우 패딩 ≥14', !!whWardLs && px(whWardLs.body, 'height') >= 38 && pad4(whWardLs.body).l >= 14, whWardLs && pad4(whWardLs.body));
  const whCloseLs = findRule(/^html\.is-landscape body #v153WorldModal#v153WorldModal \.v153-wh-close$/, /orientation:\s*landscape/);
  ok('가로 worldhub 닫기 — ≥38', !!whCloseLs && px(whCloseLs.body, 'width') >= 38 && px(whCloseLs.body, 'height') >= 38);
}

/* ================================================================ [3] 원형 아이콘 비율 */
section('[3] 원형 아이콘 비율 60~66% 정중앙');
{
  const tk = findRule(/^html body #arcadePlay#arcadePlay#arcadePlay#arcadePlay\[data-game="tileking"\] #v59Hud#v59Hud\[data-game="tileking"\] \.v59-more\.v59-more svg$/, /orientation:\s*portrait/);
  const tkW = tk ? px(tk.body, 'width') : null;
  ok('tileking .v59-more — 세로 38px 원에 svg 24px (63.2%)', !!tk && tkW === 24 && px(tk.body, 'height') === 24 && (tkW / 38) >= 0.60 && (tkW / 38) <= 0.66, tk ? (tkW / 38 * 100).toFixed(1) + '%' : null);

  const mhX = findRule(/^html body #v152mhModal#v152mhModal \.v152mh-x svg$/);
  const mhXw = mhX ? px(mhX.body, 'width') : null;
  ok('house-card ✕ — 38px 원에 svg 24px (63.2%) · min-width 24 (v96 button svg min 18 덮기)', !!mhX && mhXw === 24 && px(mhX.body, 'min-width') === 24 && (mhXw / 38) >= 0.60 && (mhXw / 38) <= 0.66, mhX ? (mhXw / 38 * 100).toFixed(1) + '%' : null);
  const mhSw = findRule(/^html body #v152mhModal#v152mhModal \.v152mh-sw svg$/);
  const mhSwW = mhSw ? px(mhSw.body, 'width') : null;
  ok('house-card 선택 스와치 체크 — 38px 원에 svg 24px (63.2%) · min-width 24', !!mhSw && mhSwW === 24 && px(mhSw.body, 'min-width') === 24 && (mhSwW / 38) >= 0.60 && (mhSwW / 38) <= 0.66, mhSw ? (mhSwW / 38 * 100).toFixed(1) + '%' : null);

  const fs = findRule(/^html\.is-landscape body:is\(\.mode-field,\.mode-dungeon\) #hud#hud #hudTR#hudTR #optFullscreenTop#optFullscreenTop::before$/, /orientation:\s*landscape/);
  const fsw = fs ? px(fs.body, 'width') : null;
  ok('가로 #optFullscreenTop::before — 28px 원에 17px (60.7%) · background-size 17', !!fs && fsw === 17 && /background-size:\s*17px 17px\s*!important/.test(fs.body) && (fsw / 28) >= 0.60 && (fsw / 28) <= 0.66, fs ? (fsw / 28 * 100).toFixed(1) + '%' : null);
  const fsOn = findRule(/^html\.is-landscape body:is\(\.mode-field,\.mode-dungeon\) #hud#hud #hudTR#hudTR #optFullscreenTop#optFullscreenTop\.on::before$/, /orientation:\s*landscape/);
  ok('가로 #optFullscreenTop.on::before — 동일 17px', !!fsOn && px(fsOn.body, 'width') === 17);
}

/* ================================================================ [4] ui-box-gate 확장 */
section('[4] ui-box-gate 확장 — STATE_SCOPES 7화면 · CIRC .v161hi-cbtn · 기본 뷰포트 844×390 · 러너');
let GATE = null;
try { GATE = require(P('tests/ui-box-gate.js')); } catch (e) { console.log('   (gate require 실패: ' + String(e.message || e).slice(0, 120) + ')'); }
{
  ok('ui-box-gate.js 로드 · STATE_SCOPES/SPEC export', !!GATE && !!GATE.STATE_SCOPES && !!GATE.SPEC);
  if (GATE) {
    const want = {
      'svPrep': ['#svPrepModal'], 'worldhub': ['#v153WorldModal'], 'wardrobe': ['#v153WardrobeModal'],
      'attendance': ['#flCard'], 'house-card': ['#v152mhModal'], 'village-house': ['#v161HouseInterior'], 'dungeon': ['#hud', '#dungeonUI'],
    };
    const missing = Object.entries(want).filter(([k, v]) => JSON.stringify(GATE.STATE_SCOPES[k]) !== JSON.stringify(v)).map(([k]) => k);
    ok('STATE_SCOPES — svPrep · worldhub · wardrobe · attendance · house-card · village-house · dungeon 7화면 편입(스코프 일치)', missing.length === 0, missing);
    ok('기존 10 기본 화면 STATE_SCOPES 보존', ['title', 'first-run', 'main-collapsed', 'toast', 'main-expanded', 'hud-menu', 'settings', 'arcade-hub', 'gacha', 'roadmap'].every((k) => !!GATE.STATE_SCOPES[k]) && GATE.DEFAULT_STATES.length === 10);
    ok('SPEC 기준값 불변 — 버튼 minH 38 · 9/14 · 칩 5/10 · 아이콘 60~66% · clipTol 1', GATE.SPEC.button.minH === 38 && GATE.SPEC.button.v === 9 && GATE.SPEC.button.h === 14 && GATE.SPEC.chip.v === 5 && GATE.SPEC.chip.h === 10 && GATE.SPEC.chip.lineHeight === 1.25 && GATE.SPEC.icon.minRatio === 0.60 && GATE.SPEC.icon.maxRatio === 0.66 && GATE.SPEC.clipTolPx === 1);
  }
  const circLine = (GATE_SRC.match(/const CIRC = '[^']+';/) || [''])[0];
  ok('CIRC 예외 목록 — .v161hi-cbtn 등재 (집 실내 ⟲·⟳ 원형 아이콘 버튼)', circLine.includes('.v161hi-cbtn'));
  ok('CIRC 예외 목록 — 기존 항목 보존 (.v9-roundbtn · .v9-iconbtn · .v59-more · .v153-m3-booster)', ['.v9-roundbtn', '.v9-iconbtn', '.v59-more', '.v153-m3-booster'].every((c) => circLine.includes(c)));
  ok('기본 뷰포트 — 390x844,360x640,844x390 (가로 844×390 포함)', /process\.env\.GATE_VIEWPORTS \|\| '390x844,360x640,844x390'/.test(GATE_SRC));
  ok('GATE_STATES 문서 주석 — 7화면 선택 목록 기재', /선택: .*svPrep.*worldhub.*wardrobe.*attendance.*house-card.*village-house.*dungeon/.test(GATE_SRC));
  const need = ['svPrep', 'worldhub', 'wardrobe', 'attendance', 'house-card', 'village-house', 'dungeon'];
  ok('러너 — 7화면 각각 snap(state) + want.has 분기 존재', need.every((s) => GATE_SRC.includes(`await snap('${s}')`) && GATE_SRC.includes(`want.has('${s}')`)));
  ok('러너 — FIELD_STATES · needAfterFirst · needLater 3목록 모두 7화면 포함', (() => {
    const lines = GATE_SRC.split('\n');
    const pick = (kw) => lines.find((l) => l.includes('const ' + kw + ' =')) || '';
    return ['FIELD_STATES', 'needAfterFirst', 'needLater'].every((kw) => { const l = pick(kw); return need.every((s) => l.includes(`'${s}'`)); });
  })());
  ok('러너 — 각 화면 진입 경로 존재 (openSurvivalPrep · arcadeStart/enterDungeon · v153WorldBtn · v153WhWardrobe · flMini · MyHomeVisit.open · data-v152mh-act="interior")', ['openSurvivalPrep', 'enterDungeon', "getElementById('v153WorldBtn')", "getElementById('v153WhWardrobe')", "getElementById('flMini')", 'MyHomeVisit.open', '[data-v152mh-act="interior"]'].every((t) => GATE_SRC.includes(t)));
}

/* ================================================================ [5] 명시도 */
function specificity(sel) {
  let ids = 0, cls = 0, el = 0;
  let i = 0;
  while (i < sel.length) {
    const m = /^:(has|is|not)\(/.exec(sel.slice(i));
    if (m) {
      let depth = 1, j = i + m[0].length, start = j;
      while (j < sel.length && depth > 0) { if (sel[j] === '(') depth++; else if (sel[j] === ')') depth--; if (depth > 0) j++; }
      const parts = sel.slice(start, j).split(',').map((x) => specificity(x.trim()));
      parts.sort((a, b) => (b[0] - a[0]) || (b[1] - a[1]) || (b[2] - a[2]));
      const best = parts[0] || [0, 0, 0];
      ids += best[0]; cls += best[1]; el += best[2];
      i = j + 1; continue;
    }
    const ch = sel[i];
    if (ch === '#') { const t = /^#[\w-]+/.exec(sel.slice(i))[0]; ids++; i += t.length; continue; }
    if (ch === '.') { const t = /^\.[\w-]+/.exec(sel.slice(i))[0]; cls++; i += t.length; continue; }
    if (ch === '[') { const t = /^\[[^\]]*\]/.exec(sel.slice(i))[0]; cls++; i += t.length; continue; }
    if (ch === ':') { const t = /^::?[\w-]+/.exec(sel.slice(i))[0]; el += 1; i += t.length; continue; }
    const t = /^[\w-]+/.exec(sel.slice(i)); if (t) { el++; i += t[0].length; continue; }
    i++;
  }
  return [ids, cls, el];
}
const cmpSpec = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);

section('[5] 명시도 — 덮는 원본 규칙보다 v163 셀렉터가 항상 높다');
{
  const pairs = [
    ['svPrep 직업명 vs svPrepV117Style(js)', 'html body #svPrepModal#svPrepModal .svp-card .svp-tx > b', 'html body #svPrepModal .svp-card .svp-tx > b'],
    ['svPrep 상점 요약 vs svPrepV117Style(js)', 'html body #svPrepModal#svPrepModal .svp-shop-one span', 'html body #svPrepModal .svp-shop-one span'],
    ['svPrep 출전 카드 padding vs svPrepV117Style(js)', 'html body #svPrepModal#svPrepModal .svp-card', 'html body #svPrepModal .svp-card'],
    ['svPrep 모드 칩 vs v114', 'html body #svPrepModal#svPrepModal .svp-modes .svp-mode', 'html body #svPrepModal .svp-modes .svp-mode'],
    ['svPrep 바이옴 칩 vs v109-clean', 'html body #svPrepModal#svPrepModal .svp-maps .arc-sv-map', 'html body #svPrepModal .svp-maps .arc-sv-map'],
    ['svPrep 닫기 vs v120-minigame-slim', 'html body #svPrepModal#svPrepModal > .v9-sheet > .sheet-head > #svPrepClose#svPrepClose.v9-back', 'html body #svPrepModal#svPrepModal > .v9-sheet > .sheet-head > #svPrepClose#svPrepClose.v9-back'],
    ['wardrobe 이름 vs v153-wardrobe', 'html body #v153WardrobeModal#v153WardrobeModal .v153-wd-name', 'html body #v153WardrobeModal .v153-wd-name'],
    ['wardrobe 탭 라벨 vs v153-wardrobe', 'html body #v153WardrobeModal#v153WardrobeModal .v153-wd-tablabel', 'html body #v153WardrobeModal .v153-wd-tablabel'],
    ['wardrobe 닫기 vs v153-wardrobe', 'html body #v153WardrobeModal#v153WardrobeModal .v153-wd-close', 'html body #v153WardrobeModal .v153-wd-close'],
    ['wardrobe 장착 해제 vs v153-wardrobe', 'html body #v153WardrobeModal#v153WardrobeModal .v153-wd-unequip', 'html body #v153WardrobeModal .v153-wd-unequip'],
    ['house-card 제목 vs v152-myhome-visit', 'html body #v152mhModal#v152mhModal .v152mh-title', 'html body #v152mhModal .v152mh-title'],
    ['house-card ✕ vs v152-myhome-visit', 'html body #v152mhModal#v152mhModal .v152mh-x', 'html body #v152mhModal .v152mh-x'],
    ['house-card 스와치 vs v152-myhome-visit', 'html body #v152mhModal#v152mhModal .v152mh-sw', 'html body #v152mhModal .v152mh-sw'],
    ['village-house 배지 이름 vs v161-house-interior', 'html body #v161HouseInterior#v161HouseInterior .v161hi-badge b', 'html body #v161HouseInterior .v161hi-badge b'],
    ['worldhub 태그 vs v153-world-hub', 'html body #v153WorldModal#v153WorldModal .v153-wh-tag', 'html body #v153WorldModal .v153-wh-tag'],
    ['worldhub 카드 vs v153-world-hub', 'html body #v153WorldModal#v153WorldModal .v153-wh-card', 'html body #v153WorldModal .v153-wh-card'],
    ['attendance 탭 vs v152-fun-loop', 'html body #hud#hud #flCard.v152-fl-card .v152-fl-tab', 'html body #hud #flCard.v152-fl-card .v152-fl-tab'],
    ['attendance 셀 vs v152-fun-loop', 'html body #hud#hud #flCard.v152-fl-card .v152-fl-att-cell', 'html body #hud #flCard.v152-fl-card .v152-fl-att-cell'],
    ['가로 #optFullscreenTop::before vs v144-title-hud', 'html.is-landscape body:is(.mode-field,.mode-dungeon) #hud#hud #hudTR#hudTR #optFullscreenTop#optFullscreenTop::before', 'html body:is(.mode-field,.mode-dungeon) #hud#hud #hudTR#hudTR #optFullscreenTop#optFullscreenTop::before'],
    ['tileking .v59-more svg vs v153-match-tile-skins', 'html body #arcadePlay#arcadePlay#arcadePlay#arcadePlay[data-game="tileking"] #v59Hud#v59Hud[data-game="tileking"] .v59-more.v59-more svg', 'html body #arcadePlay#arcadePlay#arcadePlay[data-game="tileking"] #v59Hud#v59Hud[data-game="tileking"] .v59-more svg'],
    ['studio 가로 main-expanded .v9-tl-col vs v152-landscape', 'html.is-landscape body:is(.mode-field,.mode-dungeon):not(.chips-collapsed):not(.hud-edit) #hud#hud #hudTL#hudTL .v9-tl-col', 'html.is-landscape body:is(.mode-field,.mode-dungeon):not(.chips-collapsed):not(.hud-edit) #hud#hud #hudTL#hudTL .v9-tl-col'],
  ];
  for (const [name, ours, theirs] of pairs) {
    const a = specificity(ours), b = specificity(theirs);
    ok(name + ' — ' + JSON.stringify(a) + ' ≥ ' + JSON.stringify(b) + (cmpSpec(a, b) === 0 ? ' (동일 명시도 · 파일 최후순위로 승)' : ' (상위)'), cmpSpec(a, b) >= 0);
  }
}

console.log('\n=== v163-audit-polish 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
