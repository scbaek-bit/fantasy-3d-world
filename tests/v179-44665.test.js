/* v179 병렬 2 — 44665 모카 박스 좌상단 고정 · 강아지 간식 저대비 소탕 · 44667 오락실 카드 여백/▶ 제거/잠금 숫자 · 44669 러시 결과창 버튼 상향·흰 알약·상단 잘림
   실행: node tests/v179-44665.test.js   (Node + jsdom + 자체 캐스케이드 · Chromium/스샷 0 · 결정적)

   [0] 문법 · 파일 · blur 0
   [1] 44665 #qtChip — placeUI 세로 [180, vh*0.30] 하드 클램프 (flMini·toastLayer·tlCol 360 이어도 ≤253) · CSS 200px 컴팩트
   [2] 44665 저대비 — #btnContext #ctxLabel 크림(≥7:1, 딥틸 2.39→제거) · #qtTameBadge 골드(≥7:1) · 전 CSS 자동 스캔 실효 0건
   [3] 44667 오락실 허브 — 카드 padding 12/12/14 · 펼침 구분선 ≥10px · ▶(.v120-playico) 숨김 · 잠긴 단계 숫자 대비 ≥5:1
   [4] 44669 러시 결과창 — .res-btns order 40 < .lw-board-wrap order 50 · 흰 알약 → 다크 슬레이트·골드 림 · 상단 padding-top≥16 + safe-area */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 500))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 500)); }
}
function section(t) { console.log('\n' + t); }

const QMOD = 'js/petland-v173-quest-tame.js';
const QCSS = 'style-v173-quest-tame.css';
const DARK = 'style-bundle-v167-171.css';
const MGUI = 'style-v172-minigame-ui.css';
const TOOL = 'tools-fantasy3d/dark-on-dark-audit-v179.mjs';
const CSS_FILES = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css')).sort();
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const qcss = strip(read(QCSS));
const darkCss = strip(read(DARK));
const mguiCss = strip(read(MGUI));

/* ---------- WCAG 대비 계산 ---------- */
const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const over = (fg, a, bg) => [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/* ================================================================ [0] 문법 · 파일 · blur 0 */
section('[0] 문법 · 파일 · blur 0');
{
  let syntaxOK = true, err = '';
  for (const f of [QMOD, TOOL]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syntaxOK = false; err = f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — 모듈 + 스캔 도구 통과', syntaxOK, err);
  /* v181 릴리스 가드 갱신: 루트 CSS 37장(style-v181-slots.css 신규 1장) · 실효 blur(>0) 0건(blur(0) 만 허용 — v180 신규 CSS 계약) */
  ok('CSS 37장 유지 · 전 CSS 실효 blur(>0) 0건', CSS_FILES.length === 37 && CSS_FILES.every((f) => !/blur\((?!0\))/i.test(strip(read(f)))), CSS_FILES.length);
  ok('스캔 도구 존재 — tools-fantasy3d/dark-on-dark-audit-v179.mjs (전 CSS 37장 · jsdom 실효 캐스케이드)', fs.existsSync(P(TOOL)) && /CSS/.test(read(TOOL)));
}

/* ================================================================ 공용 jsdom 로더 (v177 방식) */
function loadQuest(win, doc) {
  const g = { coins: 100, snacks: 5, treats: 1, evoGold: 0, tamed: 0, hero: { cls: 'knight', lvl: 1, xp: 0, gearLv: 1 }, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 }, captured: [], nextUid: 1, questTame: undefined };
  const D = {
    game: g, app: { mode: 'field' }, save() { return true; }, addHeroXp(n) { g.hero.xp += n; return { lvl: g.hero.lvl, xp: g.hero.xp, ups: 0 }; },
    grantPet(k) { const e = { uid: g.nextUid++, key: k, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(e); return e; },
    codexCount() { return new Set(g.captured.map((c) => c.key)).size; }, v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    UI: { toast() {}, refreshHud() {} }, SfxJuice: { upgrade() {}, eggHatch() {}, uiClick() {}, uiTab() {} }
  };
  const W = { field: { player: { x: 0, z: 5 } }, wildV93: { pool: [] }, heroGearUp(n) { g.hero.gearLv += n; return { gearLv: g.hero.gearLv }; } };
  D.W = W; D.defaultGame = function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; };
  win.CPL = D; win.SfxJuice = D.SfxJuice;
  let loadErr = null;
  if (!win.CPL || !win.document.getElementById('hud')) { /* separate bare dom case sets CPL itself */ }
  try { win.eval(read(QMOD)); } catch (e) { loadErr = e; }
  return { Q: D.QuestTame, loadErr };
}

/* ================================================================ [1] 44665 #qtChip placeUI */
section('[1] 44665 #qtChip — 세로 [180, vh*0.30] 하드 클램프 · 200px 컴팩트');
{
  const dom = new JSDOM('<!doctype html><html><head><meta name="color-scheme" content="light only"></head><body class="mode-field">' +
    '<div id="hud">' +
      '<div id="hudTL"><div class="v9-mini-col"><button id="mapBtn"></button><button id="chatBtn"></button><button id="codexChip"></button></div><div class="v9-tl-col"></div>' +
      '<div id="heroHud"></div></div>' +
      '<div id="hudTR"></div><button id="flMini" class="v152-fl-chip"></button>' +
      '<div id="actionCluster"></div><div id="joyBase"></div><div id="toastLayer"></div></div></body></html>',
    { url: 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  const mkRect = (el, l, t, w, h) => { if (!el) return; el.getBoundingClientRect = () => ({ x: l, y: t, left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }); };
  const clearRect = (el) => { if (el) el.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }); };
  /* 실기기 44665 재현: 채팅·펫 bottom 188 · flMini(우측 미션 0/3) bottom 242 · toastLayer(빈 레이어) top 292 */
  mkRect(doc.getElementById('mapBtn'), 20, 26, 84, 84);
  mkRect(doc.getElementById('chatBtn'), 20, 154, 34, 34);
  mkRect(doc.getElementById('codexChip'), 62, 154, 34, 34);
  mkRect(doc.querySelector('.v9-mini-col'), 10, 26, 84, 162);
  mkRect(doc.querySelector('.v9-tl-col'), 102, 26, 240, 110);
  mkRect(doc.getElementById('hudTL'), 10, 26, 340, 162);
  mkRect(doc.getElementById('heroHud'), 122, 88, 173, 48);
  mkRect(doc.getElementById('hudTR'), 290, 26, 88, 304);
  mkRect(doc.getElementById('flMini'), 294, 214, 84, 28);
  mkRect(doc.getElementById('toastLayer'), 25, 292, 340, 0);
  mkRect(doc.getElementById('actionCluster'), 150, 700, 230, 120);
  mkRect(doc.getElementById('joyBase'), 20, 696, 132, 132);

  const { Q, loadErr } = loadQuest(win, doc);
  if (Q && typeof Q.boot === 'function') { try { Q.boot(); } catch (e) { } }
  ok('jsdom 로드 · #qtChip 세로 — 채팅·펫 bottom 188 + 8 = top 196 (flMini·toastLayer 무시)',
    !loadErr && !!Q && (() => { const r = Q.placeUI(); return r.visible === true && r.top === 196 && doc.body.style.getPropertyValue('--v173-qt-top') === '196px'; })(), loadErr && String(loadErr));

  ok('44665 핵심 — 가짜 #flMini·#toastLayer·#tl 박스 bottom 360 을 줘도 #qtChip top ≤ 253 (vh*0.30 하드 클램프) · 43% 중앙으로 안 내려감', (() => {
    mkRect(doc.getElementById('flMini'), 10, 332, 84, 28);      /* bottom 360, 같은 가로 폭 */
    mkRect(doc.getElementById('toastLayer'), 0, 316, 340, 44); /* bottom 360, 전체 폭 */
    mkRect(doc.querySelector('.v9-tl-col'), 8, 316, 300, 44);  /* bottom 360 */
    mkRect(doc.getElementById('heroHud'), 8, 316, 200, 44);    /* bottom 360 */
    mkRect(doc.getElementById('hudTR'), 290, 26, 88, 500);
    const r = Q.placeUI();
    return r.top === 196 && r.top <= 253 && r.top >= 180 && doc.body.style.getPropertyValue('--v173-qt-top') === '196px';
  })());

  ok('44665 폴백 — chat·codex 실측 0(초기 프레임)이어도 CSS 기본값 밴드(200~220) · top 200 (340 아님)', (() => {
    clearRect(doc.getElementById('chatBtn')); clearRect(doc.getElementById('codexChip'));
    const r = Q.placeUI();
    return r.top === 200 && r.visible === true;
  })());

  ok('44665 하드 클램프 상한 — chatBtn bottom 700(이상값) → top = round(844*0.30) = 253', (() => {
    mkRect(doc.getElementById('chatBtn'), 20, 666, 34, 34);
    const r = Q.placeUI();
    return r.top === 253;
  })());

  ok('44665 하드 클램프 하한 — chatBtn bottom 20 → top = 180 (180 미만 금지)', (() => {
    mkRect(doc.getElementById('chatBtn'), 20, -14, 34, 34);
    const r = Q.placeUI();
    return r.top === 180;
  })());

  ok('가로 844×390 — top 112 유지 · heroHud/flMini 아래 스택 + vh*0.36(140) 상한 클램프', (() => {
    Object.defineProperty(win, 'innerWidth', { value: 844, configurable: true });
    Object.defineProperty(win, 'innerHeight', { value: 390, configurable: true });
    mkRect(doc.getElementById('mapBtn'), 8, 4, 38, 38);
    mkRect(doc.getElementById('chatBtn'), 50, 9, 28, 28); mkRect(doc.getElementById('codexChip'), 82, 9, 28, 28);
    mkRect(doc.querySelector('.v9-mini-col'), 8, 4, 102, 38);
    mkRect(doc.querySelector('.v9-tl-col'), 114, 4, 148, 28);
    mkRect(doc.getElementById('hudTL'), 8, 4, 255, 38);
    mkRect(doc.getElementById('heroHud'), 8, 46, 132, 22);
    mkRect(doc.getElementById('hudTR'), 680, 4, 156, 28);
    mkRect(doc.getElementById('flMini'), 8, 76, 84, 28);
    mkRect(doc.getElementById('actionCluster'), 600, 290, 230, 100); mkRect(doc.getElementById('joyBase'), 20, 290, 120, 100);
    const r1 = Q.placeUI();
    mkRect(doc.getElementById('flMini'), 8, 200, 84, 28); /* 이상값 bottom 228 → cap 140 */
    const r2 = Q.placeUI();
    return r1.land === true && r1.top === 112 && r2.top === 140;
  })());
  try { Q && Q.stop && Q.stop(); dom.window.close(); } catch (e) {}

  /* CSS 트래커 규격 (v179 컴팩트) */
  const chipRule = (qcss.match(/html body #hud #qtChip\.v173-qt-chip \{[\s\S]*?\n\}/) || [''])[0];
  ok('CSS — --v173-qt-top 기본 210px (200~220 밴드 · 280/340 금지)', (() => {
    const m = /--v173-qt-top:\s*(\d+)px/.exec(qcss);
    return !!m && +m[1] >= 200 && +m[1] <= 220;
  })());
  ok('CSS — max-width min(200px, 52vw) !important · border-radius 14px !important · padding 5px 10px 유지', /max-width:\s*min\(200px, 52vw\) !important/.test(chipRule) && /border-radius:\s*14px !important/.test(chipRule) && /padding:\s*5px 10px !important/.test(chipRule));
  ok('CSS — 텍스트 max-width 132px (200px 폭 2줄 정렬 · Lv.2 해금 잘림 0) · unlock nowrap/margin-left auto', /\.v173-qt-txt \{[\s\S]*?max-width:\s*132px !important/.test(qcss) && /\.v173-qt-unlock \{[\s\S]*?white-space:\s*nowrap !important/.test(qcss) && /\.v173-qt-unlock \{[\s\S]*?margin-left:\s*auto !important/.test(qcss));
}

/* ================================================================ [2] 44665 저대비 소탕 + 전 CSS 자동 스캔 */
section('[2] 44665 저대비 — 강아지·간식(#btnContext #ctxLabel) · #qtTameBadge · 전 CSS 자동 스캔 0건');
{
  /* v54-125 의 딥틸 규칙은 그대로 존재(기반) — v169(다크 글라스) 위에서 v179 크림 규칙이 이겨야 한다 */
  const oldTeal = /#btnContext #ctxLabel \{ color: var\(--u118-teal\) !important/.test(strip(read('style-bundle-v54-125.css')));
  ok('기반 확인 — v54-125 딥틸(#0F766E) #ctxLabel 규칙 존재(이전 대비 2.39:1)', oldTeal && contrast(hex('#0F766E'), over([24, 34, 52], .84, [128, 128, 128])) < 4.5);
  const ctxRule = (darkCss.match(/html body\.mode-field #hud#hud #actionCluster#actionCluster #btnContext #ctxLabel:not\(\.v152-de-title\) \{[\s\S]*?\n\}/) || [''])[0];
  ok('v179 — #btnContext #ctxLabel:not(.v152-de-title) 규칙 · color var(--v169-cream) !important (특이도 6 ID 로 딥틸 4 ID 를 이김)', /color:\s*var\(--v169-cream\) !important/.test(ctxRule) && /opacity:\s*1 !important/.test(ctxRule));
  const ctxContrast = Math.min(contrast(hex('#F5ECD6'), over([24, 34, 52], .84, [128, 128, 128])), contrast(hex('#F5ECD6'), over([14, 22, 36], .78, [128, 128, 128])));
  ok('#ctxLabel 새 대비 ≥ 7:1 — 크림 #F5ECD6 on 다크 글라스 (' + ctxContrast.toFixed(2) + ':1)', ctxContrast >= 7);

  const badgeRule = (qcss.match(/html body #hud #qtTameBadge\.v173-qt-tame-badge \{[\s\S]*?\n\}/) || [''])[0];
  const badgeC = Math.min(contrast(hex('#FFE27A'), [16, 24, 38]), contrast(hex('#FFE27A'), over([30, 42, 64], .94, [16, 24, 38])));
  ok('#qtTameBadge — color var(--v173-qt-gold)(#FFE27A) on rgba(16,24,38,.94) 대비 ≥ 7:1 (' + badgeC.toFixed(2) + ':1)', /color:\s*var\(--v173-qt-gold\) !important/.test(badgeRule) && badgeC >= 7);
  ok('#qtTameBadge .qt-tb-txt color inherit !important (골드 상속 유지)', /\.qt-tb-txt \{[^}]*color:\s*inherit !important/.test(qcss));

  /* 전 CSS 37장 자동 정밀 스캔 (실효 캐스케이드) — 실효 0건 */
  const outJson = path.join(require('os').tmpdir(), 'v179-dark-audit-' + process.pid + '.json');
  let scan = null, scanErr = '';
  try {
    execFileSync(process.execPath, [P(TOOL), '--json', outJson, ROOT], { cwd: ROOT, stdio: 'pipe' });
    scan = JSON.parse(fs.readFileSync(outJson, 'utf8'));
  } catch (e) { scanErr = String(e.stderr || e).slice(0, 300); }
  ok('dark-on-dark-audit-v179 실행 — 전 CSS 37장 · 실효 저대비(dark-on-dark / light-on-light) 0건', !!scan && scan.cssFiles === 37 && Array.isArray(scan.findings) && scan.findings.length === 0, scanErr || (scan && scan.findings && scan.findings.map((f) => f.dom + ' ' + f.el + ' ' + f.contrast).slice(0, 6)));
}

/* ================================================================ [3] 44667 오락실 허브 */
section('[3] 44667 오락실 허브 — 카드 여백 · 펼침 구분선 간격 · ▶ 제거 · 잠긴 단계 숫자 대비');
{
  const cardRule = (darkCss.match(/html body:not\(#v170ga\):not\(#v170gb\):not\(#v170gc\) #arcadeHubModal#arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody#arcadeBody\.v117-hub \.arc-card\.v98-row \{[\s\S]*?\n\}/) || [''])[0];
  ok('카드 여유 — .arc-card.v98-row padding 12px 12px 14px !important (첫 도전!·★ 0/90 칩이 하단 테두리에 붙지 않음)', /padding:\s*12px 12px 14px !important/.test(cardRule));
  ok('펼침 구분선 간격 — .open .v98-detail margin-top 10px !important · .open .v98-detail > .v120-roll padding-top 10px !important (Ch.1 산호초 초입 구분선 ≥10px)',
    /\.arc-card\.v98-row\.open \.v98-detail \{\s*margin-top:\s*10px !important/.test(darkCss) && /\.arc-card\.v98-row\.open \.v98-detail > \.v120-roll \{\s*padding-top:\s*10px !important/.test(darkCss));
  ok('▶ 제거 — .v98-play .v120-playico { display: none !important; content: none !important } (텍스트만 「바로 플레이」)', (() => {
    const m = darkCss.match(/#arcadeHubModal#arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody#arcadeBody\.v117-hub \.arc-card\.v98-row \.v98-play \.v120-playico[^{]*\{[^}]*\}/);
    return !!m && /display:\s*none !important/.test(m[0]) && /content:\s*none !important/.test(m[0]);
  })());
  const lockRule = (darkCss.match(/\.arc-card\.v98-row \.v120-stg\.lock,\s*\n[^{]*\.v120-stg\[disabled\] \{[\s\S]*?\n\}/) || [''])[0];
  ok('잠긴 단계 숫자(2·3·4·5) — color rgba(245, 236, 214, .72) !important · opacity 1 !important (이전 opacity .7 × .68 → 4.23:1)', /color:\s*rgba\(245, 236, 214, \.72\) !important/.test(lockRule) && /opacity:\s*1 !important/.test(lockRule));
  const lockBg = over([18, 27, 44], .70, [25, 37, 58]);
  const lockFg = over([245, 236, 214], .72, lockBg);
  const lockC = contrast(lockFg, lockBg);
  ok('잠긴 단계 숫자 대비 ≥ 5:1 (' + lockC.toFixed(2) + ':1)', lockC >= 5);
}

/* ================================================================ [4] 44669 팡팡 러시! 결과창 */
section('[4] 44669 러시 결과창 — 한 번 더 버튼 상향(order) · 흰 알약 다크 통일 · 상단 잘림 방지');
{
  ok('결과 카드 레이아웃 기반 — .res-card display:flex · flex-direction:column (order 유효)', /\.res-card\{[^}]*display:flex;\s*flex-direction:column/.test(strip(read('style-bundle-core.css'))));
  const btnsOrder = /#arcadeResult#arcadeResult \.res-card\.rush > \.res-btns \{\s*order:\s*(\d+) !important/.exec(mguiCss);
  const lwOrder = /#arcadeResult#arcadeResult \.res-card\.rush > \.lw-board-wrap \{\s*order:\s*(\d+) !important/.exec(mguiCss);
  ok('한 번 더 + 보조 버튼(.res-btns) 이 LAST WAR 강화 보드(.lw-board-wrap) 위로 — order ' + (btnsOrder && btnsOrder[1]) + ' < ' + (lwOrder && lwOrder[1]), !!btnsOrder && !!lwOrder && +btnsOrder[1] < +lwOrder[1]);
  const pillRule = (mguiCss.match(/#arcadeResult#arcadeResult \.res-card\.rush \.v163-jp-sumitem \{[\s\S]*?\n\}/) || [''])[0];
  ok('흰 알약 3개(최고 분대·처치·점수) → 다크 슬레이트 rgba(15, 25, 38, .85) + 골드 림 rgba(232, 199, 122, .38) + #F5ECD6', /background-color:\s*rgba\(15, 25, 38, \.85\) !important/.test(pillRule) && /box-shadow:\s*inset 0 0 0 1px rgba\(232, 199, 122, \.38\) !important/.test(pillRule) && /color:\s*#F5ECD6 !important/.test(pillRule));
  ok('알약 숫자 b · 아이콘 sumi → #FDE68A !important', /\.res-card\.rush \.v163-jp-sumitem b \{\s*color:\s*#FDE68A !important/.test(mguiCss) && /\.res-card\.rush \.v163-jp-sumitem \.v163-jp-sumi \{\s*color:\s*#FDE68A !important/.test(mguiCss));
  const pillBg = over([15, 25, 38], .85, [25, 37, 58]);
  ok('알약 대비 ≥ 7:1 — 라벨 #F5ECD6 ' + contrast(hex('#F5ECD6'), pillBg).toFixed(2) + ':1 · 숫자 #FDE68A ' + contrast(hex('#FDE68A'), pillBg).toFixed(2) + ':1', contrast(hex('#F5ECD6'), pillBg) >= 7 && contrast(hex('#FDE68A'), pillBg) >= 7);
  ok('상단 잘림 방지 — .res-card.rush padding-top max(16px, safe+12px) · #arcadeResult padding-top max(14px, safe+12px) · justify-content flex-start + overflow-y auto (:has(.res-card.rush))',
    /#arcadeResult#arcadeResult \.res-card\.rush \{\s*padding-top:\s*max\(16px, calc\(env\(safe-area-inset-top, 0px\) \+ 12px\)\) !important/.test(mguiCss) &&
    /#arcadeResult#arcadeResult \{\s*padding-top:\s*max\(14px, calc\(env\(safe-area-inset-top, 0px\) \+ 12px\)\) !important/.test(mguiCss) &&
    /#arcadeResult#arcadeResult\.v184-h-res-card-rush\.v184-h-res-card-rush \{\s*justify-content:\s*flex-start !important/.test(mguiCss) && /overflow-y:\s*auto !important/.test(mguiCss));
  ok('흰 배경 알약 잔재 0 — 러시 결과창 v163-jp-sumitem 의 rgba(255,255,255,.88) 은 v179 다크 규칙이 덮는다', /\.v163-jp-sumitem\{\s*\n?\s*display:inline-flex[\s\S]*?background:rgba\(255,255,255,\.88\)/.test(strip(read('style-v163-juice-pack.css'))) && /\.res-card\.rush \.v163-jp-sumitem \{[\s\S]*?background-color:\s*rgba\(15, 25, 38, \.85\) !important/.test(mguiCss));
}

console.log('\n============================================================');
console.log('v179-44665.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
