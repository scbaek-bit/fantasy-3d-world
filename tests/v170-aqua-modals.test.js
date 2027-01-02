/* v170 2차-5 — 『오션 먹방!』 내부 팝업/모달 「원신 스타일」 통일 (style-v170-aqua-modals.css)
   실행: node tests/v170-aqua-modals.test.js   (Node + jsdom · Playwright/브라우저/스크린샷 미사용)
   검증:
   A. 파일 · 문법(node --check 무접촉 JS 4종) · 신규 CSS 존재 · 중괄호 균형 · 외부 요청 0(data: SVG 2개만)
      · index.html 링크 1줄(v170-genshin-modals.css 바로 다음 · </head> 직전) · 원신 토큰 · 모든 규칙 접두사
   B. 커버리지 — 알까기·내 물고기 모달(#aquaEggModal · 4탭) · 부화 결과 카드 · 알까기 결과 카드
      · 출전 물고기 선택(#aquaFishPick) · 8인 방(#aquaRoomModal) · 상점/상세 정보 드로어(#v59InfoDrawer · 아쿠아 스코프)
   C. 클래스 실재성 — CSS 가 참조하는 aeg-/aqpk-/aqr-/v59m-/v59-info- 클래스가 전부 실제 JS 마크업 문자열에 존재
   D. "짜잔!" 골드 리빌 · 골드 CTA · 60fps backdrop-filter: none · v169 #aqRankMini 무접촉
   E. 유지 계약 — JS 무접촉(v170a 문자열 0) · SAVE_KEY/SAVE_VERSION 무접촉 · v106/AUI 마크업 앵커 보존
   F. jsdom 실동작 — 기존 !important 규칙 위에서도 다크 슬레이트로 계산 · 아쿠아 스코프 밖(#arcadePlay[data-game=tileking]) 침범 0
      · 활성 변종 필터([data-aeg-vf]) 판별 · 모든 셀렉터가 실제 마크업 샘플에 매칭(0-hit 0)
      (jsdom 은 var() 를 해석하지 않으므로 계산값 검증은 리터럴 색·그라데이션만, var() 토큰 규칙은 CSS 원문으로 검증) */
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

const CSS_PATH = 'style-v170-aqua-modals.css';
const CSS = read(CSS_PATH);
const CSSX = CSS.replace(/\/\*[\s\S]*?\*\//g, '');   /* 주석 제거본 — 토큰/금지어 검사용 */
const V106 = read('js/petland-v106-games.js');
const AUI = read('js/petland-arcade-ui.js');
const TRAITS = read('js/petland-aqua-traits.js');
const HTML = read('index.html');
const PREFIX = 'html body:not(#v170ga):not(#v170gb):not(#v170gc)';

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t + ' ==='); }

/* CSS 규칙 머리(접두사로 시작하는 줄) → 셀렉터 목록 */
function ruleHeads(css) {
  const out = []; let buf = [];
  css.split('\n').forEach((l) => {
    if (/^html body/.test(l)) { buf.push(l.trim()); if (l.indexOf('{') >= 0) { out.push(buf.join(' ')); buf = []; } }
  });
  return out;
}
/* 콤마 분리 — :is(...) · :not(...) 안의 콤마는 자르지 않는다 */
function selectorsOf(head) {
  const s = head.slice(0, head.lastIndexOf('{'));
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
/* 규칙 블록(선언부) 추출 — head 문자열로 시작하는 첫 규칙 */
function block(sel) {
  const i = CSSX.indexOf(sel + ' {');
  if (i < 0) return '';
  const j = CSSX.indexOf('}', i);
  return CSSX.slice(i, j + 1);
}

/* ================================================================ A) 파일 · 문법 · index 링크 · 토큰 */
section('[A] 문법 · style-v170-aqua-modals.css · index 링크 · 원신 토큰');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v106-games.js', 'js/petland-arcade-ui.js', 'js/petland-aqua-traits.js', 'js/petland-v108-aqua3d.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — 무접촉 JS 4종(오션 게임 · 아쿠아 UI · 특성 · aqua3d)', syn, err || undefined);

  ok('신규 CSS 존재 — style-v170-aqua-modals.css', fs.existsSync(P(CSS_PATH)));
  const ob = (CSSX.match(/\{/g) || []).length, cb = (CSSX.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 (120쌍 이상)', ob === cb && ob >= 120, { ob, cb });
  ok('CSS 외부 요청 0 — @import 0 · http(s) url() 0 · url() 은 data: SVG 2개(골드 ✕ 글리프)뿐',
    !/@import/i.test(CSSX) && !/url\(\s*["']?https?:/i.test(CSSX) && (CSSX.match(/url\(/g) || []).length === 2 &&
    (CSSX.match(/url\("data:image\/svg\+xml/g) || []).length === 2 && !/assets\//.test(CSSX));

  ok('index.html — style-v170-aqua-modals.css?v=175 정확히 1회 · v170-genshin-modals.css 바로 다음 · v171 3종(hud-map·field-modals·aqua-root) 바로 앞',
    (HTML.match(/style-v170-aqua-modals\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v170-genshin-modals.css?v=175">\n<link rel="stylesheet" href="style-v170-aqua-modals.css?v=175">\n<link rel="stylesheet" href="style-v171-hud-map.css?v=175">\n<link rel="stylesheet" href="style-v171-field-modals.css?v=175">\n<link rel="stylesheet" href="style-v171-aqua-root.css?v=175">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=175">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=175">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=175">\n</head>'));

  ok('다크 슬레이트 글래스 rgba(16, 24, 38, .94)', CSSX.includes('rgba(16, 24, 38, .94)'));
  ok('얇은 골드 림 rgba(232, 199, 122, .48)', CSSX.includes('--v170a-rim: rgba(232, 199, 122, .48)'));
  ok('크림 텍스트 #F5ECD6 · 골드 텍스트 #FFE27A', CSSX.includes('--v170a-cream: #F5ECD6') && CSSX.includes('--v170a-gold: #FFE27A'));
  ok('골드 CTA 그라데이션(#FFE58C→#F3C65B→#D9A23C) + 골드 엣지 #8A6420',
    CSSX.includes('linear-gradient(180deg, #FFE58C 0%, #F3C65B 52%, #D9A23C 100%)') && CSSX.includes('--v170a-gold-edge: #8A6420'));
  ok('60fps 보호 — backdrop-filter: none !important 6개 이상 · 이 파일에 backdrop-filter: blur 0',
    (CSSX.match(/backdrop-filter:\s*none\s*!important/g) || []).length >= 6 && !/backdrop-filter:\s*blur/i.test(CSSX));

  const heads = ruleHeads(CSSX);
  const bad = heads.filter((h) => h.indexOf(PREFIX) !== 0);
  ok('모든 규칙 머리가 html body:not(#v170ga):not(#v170gb):not(#v170gc) 접두사', heads.length >= 120 && bad.length === 0, { heads: heads.length, bad: bad.slice(0, 2) });
  ok('특이도 — 기존 2중 id 규칙(#aquaEggModal#aquaEggModal .aeg-x.aeg-x)을 이기는 스코프 존재',
    CSSX.includes(PREFIX + ' #aquaEggModal#aquaEggModal .aeg-x.aeg-x') && CSSX.includes(PREFIX + ' #aquaRoomModal#aquaRoomModal .aqr-x.aqr-x'));
  ok('v169 소유 #aqRankMini(우측 미니 리더보드) 무접촉 · HUD(#v59Hud · #aquaHud · aqv168) 무접촉',
    !/#aqRankMini/.test(CSSX) && !/#v59Hud|#aquaHud|aqv168|#aqChestTimer|#aqGoldEggBar|#aqHatchBtn|#aquaEggBtn/.test(CSSX));
}

/* ================================================================ B) 커버리지 */
section('[B] 커버리지 — 알까기 4탭 · 부화 결과 · 알까기 결과 · 물고기 선택 · 8인 방 · 상점 드로어');
{
  for (const sel of [
    '#aquaEggModal .aeg-card',
    '#aquaEggModal .aeg-sticky',
    '#aquaEggModal .aeg-info',
    '#aquaEggModal .aeg-tabs',
    '#aquaEggModal .aeg-tab.on',
    '#aquaEggModal .aeg-stage',
    '#aquaEggModal .aeg-tier',
    '#aquaEggModal .aeg-tier.on',
    '#aquaEggModal .aeg-tier em.price',
    '#aquaEggModal .aeg-result',
    '#aquaEggModal .aeg-actions',
    '#aquaEggModal .aeg-amt button',
    '#aquaEggModal .aeg-hatch',
    '#aquaEggModal .aeg-tip',
    '#aquaEggModal .aeg-equipbar',
    '#aquaEggModal [data-aeg-vf]',
    '#aquaEggModal .aeg-fcard',
    '#aquaEggModal .aeg-fcard.equipped',
    '#aquaEggModal .aeg-mhead',
    '#aquaEggModal .aeg-mgrade',
    '#aquaEggModal .aeg-mslot',
    '#aquaEggModal .aeg-merge-btn',
    '#aquaEggModal .aeg-refund-btn',
    '#aquaEggModal .aeg-mcard',
    '#aquaEggModal .aeg-rank',
    '#aquaEggModal .aeg-rank-row',
    '#aquaEggModal .aeg-rank-row.me',
    '#aquaEggModal .aeg-play',
    '#aquaEggModal .aeg-play-msg',
    '#aquaEggModal .aeg-skip',
    '#aquaEggModal .aeg-play-ok',
    '#aquaEggModal .aeg-res-title',
    '#aquaEggModal .aeg-resgrid',
    '#aquaEggModal .aeg-rc',
    '#aquaEggModal .aeg-rc.new',
    '#aquaFishPick .aqpk-card-w',
    '#aquaFishPick .aqpk-card',
    '#aquaFishPick .aqpk-go',
    '#aquaRoomModal .aqr-card',
    '#aquaRoomModal .aqr-code',
    '#aquaRoomModal .aqr-btn',
    '#aquaRoomModal .aqr-leave',
    '#arcadePlay[data-game="aqua"] #v59InfoDrawer .v59-info-sheet',
    '#arcadePlay[data-game="aqua"] #v59InfoDrawer .v59m-stat',
    '#arcadePlay[data-game="aqua"] #v59InfoDrawer .v59m-row',
    '#v59InfoDrawer#v59InfoDrawer .v59m-buy.can',
    '#v59InfoDrawer#v59InfoDrawer .v59-info-resume'
  ]) ok('커버리지 ' + sel, CSSX.indexOf(sel) >= 0);

  ok('알까기(뽑기) 탭 — 뽑기대 무대 · 등급 칩 · 코인 뽑기 CTA · 액션 바 다크 슬레이트',
    CSSX.includes('#aquaEggModal .aeg-stage::before') && CSSX.includes('#aquaEggModal .aeg-amt button.on') && CSSX.includes('#aquaEggModal .aeg-hatch:disabled'));
  ok('내 물고기(도감) 탭 — 출전 바 · 변종 필터 · 도감 카드(보유/출전/잠김) · CTA',
    CSSX.includes('#aquaEggModal .aeg-fcard.own') && CSSX.includes('#aquaEggModal .aeg-fcard.locked') && CSSX.includes('#aquaEggModal .aeg-fcard.equipped .cta') && CSSX.includes('#aquaEggModal .aeg-fish > div[style]'));
  ok('합치기 탭 — 등급 현황 · 슬롯 · 상태 · 합치기 골드 CTA · 재료 카드 · 빈 상태',
    CSSX.includes('#aquaEggModal .aeg-mstatus.ready') && CSSX.includes('#aquaEggModal .aeg-mcard.on') && CSSX.includes('#aquaEggModal .aeg-mempty') && CSSX.includes('#aquaEggModal .aeg-mslot.arr'));
  ok('랭킹 탭 — TOP 10 행 · 내 행(me) 골드 강조 · 순번 배지 · 구분선',
    CSSX.includes('#aquaEggModal .aeg-rank-h b') && CSSX.includes('#aquaEggModal .aeg-rank-row .rk') && CSSX.includes('#aquaEggModal .aeg-rank-row.me .rk') && CSSX.includes('#aquaEggModal .aeg-rank-sep'));
  ok('부화 결과 카드 — 결과 타일 NEW/중복 · 등급 배지 · 알 능력치 골드 · NEW 골드 글로우',
    CSSX.includes('#aquaEggModal .aeg-rc .tx > small.st') && CSSX.includes('#aquaEggModal .aeg-rc .tx > small.nw.new') && CSSX.includes('#aquaEggModal .aeg-rc-th .aeg-grade'));
  ok('상점(성장 강화) 드로어 — 통계 타일 · 강화 행 · 코인 구매 칩(가능=골드 CTA / 부족=슬레이트) · 버프 태그 · 안내 · 계속하기 골드 CTA',
    CSSX.includes('.v59m-buy.can') && CSSX.includes('.v59m-row-lb b') && CSSX.includes('.v59m-tag') && CSSX.includes('.v59m-note.goal') && CSSX.includes('.v59-info-ttl h3'));
}

/* ================================================================ C) 클래스 실재성 */
section('[C] 클래스 실재성 — CSS 가 참조하는 아쿠아 클래스가 실제 JS 마크업에 존재');
{
  const SRC = V106 + '\n' + AUI + '\n' + TRAITS;
  const cls = [...new Set((CSSX.match(/\.(aeg-[a-z0-9-]+|aqpk-[a-z0-9-]+|aqr-[a-z0-9-]+|v59m-[a-z0-9-]+|v59-info-[a-z0-9-]+)/g) || []).map((s) => s.slice(1)))];
  const missing = cls.filter((c) => SRC.indexOf(c) < 0);
  ok('CSS 참조 아쿠아 클래스 전부 실재 (' + cls.length + '종)', cls.length >= 60 && missing.length === 0, missing.slice(0, 6));

  ok('알까기 모달 마크업 앵커 — aeg-card · aeg-sticky · aeg-info · aeg-tabs(4탭) · aeg-stage · aeg-actions · aeg-play',
    V106.includes('<div class="aeg-card" role="dialog" aria-label="알까기 · 내 물고기">') && V106.includes('<div class="aeg-sticky">') &&
    V106.includes('<div class="aeg-info">') && V106.includes("data-aeg-tab=\"hatch\"") && V106.includes("data-aeg-tab=\"fish\"") &&
    V106.includes("data-aeg-tab=\"merge\"") && V106.includes("data-aeg-tab=\"rank\"") && V106.includes('<div class="aeg-stage" id="aegStage"') &&
    V106.includes('<div class="aeg-actions" id="aegActions">') && V106.includes('<div class="aeg-play" id="aegPlay" hidden>'));
  ok('부화 결과 카드 마크업 — aeg-res-title · aeg-resgrid · aeg-rc · aeg-play-ok · aeg-rc .nw.new',
    V106.includes('class="aeg-res-title"') && V106.includes("class=\"aeg-resgrid' + (single ? ' single' : '')") &&
    V106.includes("'<div class=\"aeg-rc' + (r.isNew ? ' new' : '')") && V106.includes('id="aegPlayOk"') && V106.includes('class="nw new"'));
  ok('내 물고기(도감) — 인라인 스타일 필터(background:#FFFFFF 비활성) · aeg-fcard · aqpk/aqr 마크업',
    V106.includes("background:' + (vf === 'all' ? '#1E5B52' : '#FFFFFF')") && V106.includes('class="aeg-fcard') &&
    V106.includes('<div class="aqpk-card-w" role="dialog"') && V106.includes('<div class="aqr-card" role="dialog"'));
}

/* ================================================================ D) "짜잔!" 골드 리빌 · 60fps · 골드 CTA */
section('[D] "짜잔!" 골드 리빌 · 골드 CTA · 기존 v121 닫기 ✕ 골드 재색칠');
{
  ok('"짜잔!" 리빌 배지 — .aeg-play.reveal .aeg-res-title::before content "짜잔!" + 골드 알약 + v170AqTada',
    /#aquaEggModal \.aeg-play\.reveal \.aeg-res-title::before \{\s*\n\s*content: "짜잔!";/.test(CSSX) &&
    CSSX.includes('linear-gradient(180deg, #FFE58C 0%, #F0BE4E 100%)') && /animation: v170AqTada \.46s cubic-bezier\(\.34, 1\.56, \.64, 1\) both/.test(CSSX));
  ok('결과 리빌 등장 — .aeg-play.reveal .aeg-play-res v170AqRevealIn · NEW/합성 타일 v170AqNewGlow · 키프레임 3종',
    CSSX.includes('#aquaEggModal .aeg-play.reveal .aeg-play-res') && CSSX.includes('@keyframes v170AqRevealIn') &&
    CSSX.includes('@keyframes v170AqNewGlow') && CSSX.includes('@keyframes v170AqTada'));
  ok('부화 연출 오버레이 다크 슬레이트 — .aeg-play 배경 rgba(16, 24, 38, .97) + 골드 라디얼 글로우',
    /#aquaEggModal \.aeg-play \{\s*\n\s*background-color: rgba\(16, 24, 38, \.97\) !important;/.test(CSSX) && CSSX.includes('rgba(232, 199, 122, .22) 0%'));
  ok('인라인 색을 이기는 !important 글자색 — 결과 제목(크림) · (N마리)(골드) · NEW 문구(골드) · 알 능력치(골드)',
    /#aquaEggModal \.aeg-res-title \{\s*\n\s*color: var\(--v170a-cream\) !important;/.test(CSSX) &&
    /#aquaEggModal \.aeg-res-title span \{\s*\n\s*color: var\(--v170a-gold\) !important;/.test(CSSX) &&
    /\.aeg-rc \.tx > small\.nw\.new \{\s*\n\s*color: var\(--v170a-gold\) !important;/.test(CSSX) &&
    /\.aeg-rc \.tx > small\.st \{\s*\n\s*color: var\(--v170a-gold\) !important;/.test(CSSX));
  ok('닫기 ✕ 골드 글리프 — aeg-x · aqr-x ::before data SVG stroke %23FFE27A (2개)',
    (CSSX.match(/stroke='%23FFE27A' stroke-width='2\.4'/g) || []).length === 2);
  ok('골드 CTA 적용 목록 (aeg-hatch · aeg-merge-btn · aeg-play-ok · aeg-tab.on · aeg-amt button.on · aqpk-go · v59-info-resume · v59m-buy.can …)',
    (CSSX.match(/background-image: var\(--v170a-gold-btn\) !important/g) || []).length >= 10);
  ok('골드 CTA 핵심 블록 4종 직접 확인 — aeg-hatch · aeg-play-ok · aqpk-go · v59-info-resume',
    /#aquaEggModal \.aeg-hatch \{[^}]*background: var\(--v170a-gold-btn\) !important;/.test(CSSX) &&
    /#aquaEggModal \.aeg-play-ok \{[^}]*background-image: var\(--v170a-gold-btn\) !important;/.test(CSSX) &&
    /#aquaFishPick \.aqpk-go \{[^}]*background-image: var\(--v170a-gold-btn\) !important;/.test(CSSX) &&
    /#v59InfoDrawer#v59InfoDrawer \.v59-info-resume \{[^}]*background-image: var\(--v170a-gold-btn\) !important;/.test(CSSX));
}

/* ================================================================ E) 유지 계약 */
section('[E] 유지 계약 — JS 무접촉 · 세이브 키 무접촉 · v106/AUI 앵커 보존');
{
  ok('JS 무접촉 — v106/arcade-ui/aqua-traits/aqua3d 에 이 트랙의 표식(v170a · v170-aqua · v170 2차-5) 0',
    !/v170a|v170-aqua|v170 2차-5/.test(V106) && !/v170a|v170-aqua|v170 2차-5/.test(AUI) && !/v170a|v170-aqua|v170 2차-5/.test(TRAITS) && !/v170a|v170-aqua|v170 2차-5/.test(read('js/petland-v108-aqua3d.js')));
  ok('세이브 키 · 버전 무접촉 — CSS 에 cube-pet-land · SAVE_VERSION 0', !/cube-pet-land/.test(CSSX) && !/SAVE_VERSION/.test(CSSX));
  ok('v106 알까기 결과·부화 결과 문구 계약 보존', V106.includes("res.innerHTML = '<b>코인이 부족해요!</b><span>필요 코인 ' + T.cost + ' · 보유 ' + (G.coins || 0)") && V106.includes("'부화 결과!'"));
  ok('v106 부화 3단계 타이밍 계약 보존 (126ms 피크 · 876ms 결과)', V106.includes('AQ_EGG_FLASH_PEAK_MS') && V106.includes('AQ_EGG_REVEAL_MS'));
  ok('AUI 상점(성장 강화) 모델 계약 보존 — v59AquaMenu · v59m-buy[data-v59m="buy"]', AUI.includes('function v59AquaMenu(a, slim)') && AUI.includes('class="v59m-buy') && AUI.includes('data-v59m="buy"'));
}

/* ================================================================ F) jsdom 실동작 */
section('[F] jsdom 실동작 — 기존 !important 위에서 다크 슬레이트 계산 · 아쿠아 스코프 격리 · 필터 활성 판별 · 셀렉터 전수 매칭');
(async () => {
  /* 기존 규칙(arcade-play.css · 런타임 <style id="aquaV116Css">)을 흉내 낸 rival 스타일을 먼저 깔고 우리 CSS 를 뒤에 */
  const RIVAL = [
    'html body #aquaEggModal .aeg-card { background: rgba(252,250,247,.85) !important; color: #232B2E !important; }',
    'html body #aquaEggModal .aeg-tier { background: #FFFFFF !important; }',
    'html body #aquaEggModal .aeg-tier.on { box-shadow: 0 0 0 2px #0D7A70 inset, 0 2px 0 #0D7A70 !important; }',
    'html body #aquaEggModal .aeg-play { background: #FAF8F4 !important; }',
    'html body #aquaEggModal .aeg-sticky { background: #FAF8F4 !important; }',
    'html body #aquaEggModal#aquaEggModal .aeg-x.aeg-x { background: var(--v121x-bg) !important; }',
    'html body #aquaEggModal .aeg-actions { background: #FAF8F4 !important; }',
    'html body #aquaFishPick .aqpk-card-w { background: #FAF8F4; }',
    'html body #aquaRoomModal .aqr-card { background: rgba(252,250,247,.85) !important; }',
    'html body #v59InfoDrawer#v59InfoDrawer .v59-info-sheet { background: linear-gradient(180deg, #1B2534 0%, #121A26 100%) !important; }',
    'html body #v59InfoDrawer#v59InfoDrawer .v59m-buy.can { background: var(--v120-bg-back) !important; }'
  ].join('\n');

  const MARK = `
<div id="arcadePlay" data-game="aqua" class="v59 show"><div id="v59InfoDrawer" class="v59-info on"><div class="v59-info-sheet"><div class="v59-info-head"><div class="v59-info-ttl"><small>오션 먹방! · 상세 정보</small><h3>1장 산호 바다 · Lv.12</h3></div><button class="v59-info-close" id="v59InfoClose">x</button></div><div class="v59-info-body"><div class="v59m-stats"><div class="v59m-stat"><em>크기</em><b>35.7cm</b></div></div><div class="v59m-sec"><div class="v59m-sec-t"><span>성장 강화</span><em>코인 120</em></div><div class="v59m-row"><span class="v59m-row-lb"><b>성장</b><em>Lv.2 · 성장 +10% / Lv</em></span><button type="button" class="v59m-buy can" data-v59m="buy" data-k="growth">20</button></div><div class="v59m-row"><span class="v59m-row-lb"><b>속도</b><em>Lv.0 · 이동 +7% / Lv</em></span><button type="button" class="v59m-buy" data-v59m="buy" data-k="speed" disabled>8</button></div><div class="v59m-tags"><span class="v59m-tag">질풍 8.0s</span></div><div class="v59m-note goal">FRENZY 게이지 40%</div><div class="v59m-note">부스트 준비됨</div><div class="v59m-empty">아직 없어요</div></div></div><div class="v59-info-foot"><button class="v59-info-resume" id="v59InfoResume">계속하기</button></div></div></div>
<div id="aquaEggModal" class="open" aria-hidden="false"><div class="aeg-card">
<div class="aeg-sticky"><div class="aeg-head"><b><img class="aeg-egg-hd" src="x.png">알까기 · 내 물고기</b><button type="button" class="aeg-x aeg-x" data-aeg-close="1">닫기</button></div>
<div class="aeg-info"><i><span>플레이 코인</span><b id="aegCoins">120</b></i><i><span id="aegCanLbl">일반 알</span><b id="aegCanN">2회 가능</b></i><i><span>내 물고기</span><b id="aegOwnN">3/204</b></i></div>
<div class="aeg-tabs"><button type="button" class="aeg-tab on" data-aeg-tab="hatch"><img src="e.png" alt=""><span>알까기</span><em>4</em></button><button type="button" class="aeg-tab" data-aeg-tab="fish"><span>내 물고기</span></button><button type="button" class="aeg-tab" data-aeg-tab="merge"><span>합치기</span></button><button type="button" class="aeg-tab" data-aeg-tab="rank"><span>랭킹</span></button></div></div>
<div class="aeg-pane" data-aeg-pane="hatch"><div class="aeg-stage" id="aegStage" data-tier="normal"><span class="aeg-spark k0"></span><span class="aeg-spark k1"></span><span class="aeg-spark k2"></span><span class="aeg-spark k3"></span><div class="aeg-capsule"><span class="aeg-capsule-egg" id="aegCapsuleEgg"><img src="e.png" alt=""></span><i class="aeg-capsule-shine"></i></div><b class="aeg-stage-name">일반 알</b><small class="aeg-odds">일반 70%</small><em class="aeg-stage-cost">1회 코인 8</em></div>
<div class="aeg-grid"><button type="button" class="aeg-tier on" data-aeg-tier="normal"><span class="aeg-egg"><img src="e.png"></span><b>일반 알</b><small><span class="aeg-odd">일반 70%</span></small><em class="price">코인 8</em></button><button type="button" class="aeg-tier" data-aeg-tier="gold" disabled><span class="aeg-egg"><img src="e.png"></span><b>황금 알</b><em class="price">코인 40</em></button></div>
<div class="aeg-result" id="aegResult"><b>코인이 부족해요!</b><span>필요 코인 40 · 보유 12</span></div>
<div class="aeg-actions" id="aegActions"><div class="aeg-amt"><button type="button" class="on" data-aeg-amt="1">1×</button><button type="button" data-aeg-amt="5">5×</button><button type="button" data-aeg-amt="max">전체</button></div><button type="button" class="aeg-hatch" id="aegHatchBtn">코인 뽑기!</button></div>
<div class="aeg-tip">알을 까면 실제 3D 물고기가 부화해요</div></div>
<div class="aeg-pane" data-aeg-pane="fish" hidden><div class="aeg-fish" id="aegFish"><div class="aeg-equipbar" id="aegEquipBar"><span>출전 물고기</span><b>광대물고기</b><em>속도·XP·성장: 속도 +0%</em></div>
<div style="grid-column:1/-1;display:grid;background:#FAF8F4;padding:3px 0 4px"><button type="button" data-aeg-vf="all" style="height:30px;border-radius:999px;border:1.5px solid #1E5B52;background:#1E5B52;color:#FAF8F4">전체</button><button type="button" data-aeg-vf="rare" style="height:30px;border-radius:999px;border:1.5px solid rgba(30,91,82,.18);background:#FFFFFF;color:#1E5B52">희귀 <span style="font-weight:800;opacity:.85">0</span></button></div>
<button type="button" class="aeg-fcard equipped" data-aeg-equip="clownfish_common" style="border-color:#FFD14D"><img src="f.png" alt=""><span class="tx"><b>광대물고기</b><small class="gr" style="color:#5C6B68">일반</small><small class="st">속도 +0% · XP +0% · 성장 +0%</small><span class="cta">출전 중</span></span></button>
<button type="button" class="aeg-fcard own" data-aeg-equip="puffer_rare"><img src="f.png" alt=""><span class="tx"><b>실버 복어</b><small class="gr">희귀 · 보유 ×2</small><small class="st">속도 +5% · XP +10% · 성장 +0%</small><span class="cta">탭해서 출전</span></span></button>
<button type="button" class="aeg-fcard locked" disabled><img src="f.png" alt=""><span class="tx"><b>실버 쥐치</b><small class="gr" style="color:#8A9693">희귀 · 잠김</small><small class="st">알에서 부화</small></span></button></div></div>
<div class="aeg-pane" data-aeg-pane="merge" hidden><div class="aeg-merge" id="aegMerge"><div class="aeg-mhead"><b>중복 3 → 1 · 상위 등급 랜덤!</b><span>같은 등급 중복 물고기 3마리</span></div><div class="aeg-mgrades"><i class="aeg-mgrade full" style="--gc:#5C6B68"><em>일반</em><b>3/3</b></i><i class="aeg-mgrade"><em>희귀</em><b>0/3</b></i></div><div class="aeg-mslots"><span class="aeg-mslot on"><img src="f.png" alt=""></span><span class="aeg-mslot">+</span><span class="aeg-mslot arr" aria-hidden="true">→</span><button type="button" class="aeg-mauto" id="aegMergeAuto">자동 선택</button><button type="button" class="aeg-mclear" id="aegMergeClear">비우기</button></div><div class="aeg-mstatus ready" id="aegMergeStatus">준비 완료!</div><button type="button" class="aeg-merge-btn" id="aegMergeBtn">합치기!</button><button type="button" class="aeg-refund-btn" id="aegMergeRefund" hidden>또는 코인 +120 환급</button><div class="aeg-mnote">최고 등급(전설) 중복은 전설 1마리 재합성</div><div class="aeg-mgrid" id="aegMergeGrid"><button type="button" class="aeg-mcard on" data-aeg-mkey="clownfish_common"><img src="f.png" alt=""><span class="tx"><b>광대물고기</b><small style="color:#5C6B68">일반 · 보유 ×3</small><em class="sel">선택 1/1</em></span></button></div><div class="aeg-mempty">아직 중복 물고기가 없어요</div></div></div>
<div class="aeg-pane" data-aeg-pane="rank" hidden><div class="aeg-rank" id="aegRank"><div class="aeg-rank-h"><b>실시간 순위 TOP 10</b><span>현재 2위 / 12마리</span></div><div class="aeg-rank-row me"><em class="rk">2</em><img src="f.png" alt=""><b class="nm">백승철</b><span class="fs">광대물고기</span><small class="cm">35.7cm</small></div><div class="aeg-rank-row"><em class="rk">3</em><img src="f.png" alt=""><b class="nm">현우04</b><span class="fs">쥐치</span><small class="cm">30.2cm</small></div><div class="aeg-rank-sep"></div></div></div>
<div class="aeg-play reveal" id="aegPlay" data-stage="reveal"><div class="aeg-fx" aria-hidden="true"><i class="aeg-flash"></i><i class="aeg-rays"></i><span class="aeg-shards" id="aegShards"></span></div><button type="button" class="aeg-skip" id="aegSkip"><svg></svg><img src="play.png" alt="">스킵</button><div class="aeg-play-eggs" id="aegPlayEggs"><span class="aeg-play-egg big s0"><img src="e.png" alt=""><i class="aeg-crack" aria-hidden="true"></i></span><div class="aeg-mmerge"><span class="aeg-mmat m0"><img src="f.png" alt=""></span><span class="aeg-mplus" aria-hidden="true">→</span></div></div><div class="aeg-play-msg" id="aegPlayMsg">알이 흔들흔들…</div><div class="aeg-play-fish" id="aegPlayFish"><span class="aeg-pf big"><img src="f.png" alt=""></span></div><div class="aeg-play-res" id="aegPlayRes"><div class="aeg-res-title" style="width:100%;text-align:center;font-size:16px;font-weight:900;color:#1E5B52;line-height:1.2;letter-spacing:-0.01em;white-space:nowrap;">부화 결과! <span style="color:#B4520A;">(1마리)</span></div><div class="aeg-resgrid single"><div class="aeg-rc new single"><span class="aeg-rc-th"><img src="f.png" alt=""><em class="aeg-grade" style="background:#5C6B68">일반</em></span><span class="tx"><b>실버 쥐치</b><small style="color:#1E78B8">희귀 · 일반 알</small><small>속도 +5%</small><small class="st" style="color:#0F5E55;font-weight:900">알 능력치: 성장 +2%</small><small class="nw new" style="color:#B4520A">NEW! 새 물고기 · 다음 판에 출전!</small></span></div><div class="aeg-rc"><span class="aeg-rc-th"><img src="f.png" alt=""></span><span class="tx"><b>광대물고기</b><small class="nw dup" style="color:#1E5B52">중복 +1! (보유 2마리)</small></span></div><div class="aeg-rc merged"><span class="aeg-rc-th"><img src="f.png" alt=""></span><span class="tx"><b>황금 광대물고기</b><small class="nw new">NEW! 새 물고기 획득! 다음 판에 출전!</small></span></div></div></div><button type="button" class="aeg-play-ok" id="aegPlayOk">확인</button></div>
</div></div></div>
<div id="aquaFishPick" class="open"><div class="aqpk-card-w"><div class="aqpk-head"><b>어떤 물고기로 출발할까요?</b><span>내 물고기 3/204</span></div><p class="aqpk-tip">해금한 물고기를 탭해서 고르고 출발! — <b>고른 물고기</b>의 3D 모델과 능력치로 시작해요.</p><div class="aqpk-grid" id="aqpkGrid"><button type="button" class="aqpk-card on"><span class="aqpk-th"><img src="f.png" alt=""></span><span class="aqpk-tx"><b>광대물고기</b><small style="color:#5C6B68">일반</small><em>속도 +0%</em><em class="aqpk-stat">속도 +0% · XP +0%</em></span><i class="aqpk-ck" aria-hidden="true">✓</i></button><button type="button" class="aqpk-card"><span class="aqpk-th"><img src="f.png" alt=""></span><span class="aqpk-tx"><b>실버 쥐치</b><small style="color:#1E78B8">희귀</small></span></button></div><div class="aqpk-lockh">아직 없는 물고기 — 알 까기 · 도감에서 해금 (2/204 보유)</div><button type="button" class="aqpk-card locked"><span class="aqpk-lth"><img class="aqpk-limg" src="f.png" alt=""></span><span class="aqpk-tx"><b>전설 상어</b><span class="aqpk-ld">알까기/도감 해금</span></span></button><button type="button" class="aqpk-go" id="aqpkGo">광대물고기 → 출발!</button></div></div>
<div id="aquaRoomModal" class="open"><div class="aqr-card"><div class="aqr-head"><b>3D 아쿠아 · 실시간 8인 방</b><button type="button" class="aqr-x aqr-x" data-aqr-close="1">닫기</button></div><p class="aqr-tip">들어가면 누구나 공정하게 Lv.1</p><div class="aqr-row"><span class="aqr-code" id="aqrCode">A1</span><button type="button" class="aqr-btn" id="aqrHost">다른 번호 방으로</button></div><div class="aqr-status" id="aqrStatus">방 연결 중…</div><button type="button" class="aqr-leave" id="aqrLeave">방 나가기</button></div></div>
`;

  const dom = new JSDOM('<!doctype html><html><head><style>' + RIVAL + '</style><style>' + CSS + '</style></head><body>' + MARK + '</body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', pretendToBeVisual: true });
  const w = dom.window, d = w.document;
  const cs = (sel) => { const el = d.querySelector(sel); return el ? w.getComputedStyle(el) : null; };

  const card = cs('#aquaEggModal .aeg-card');
  ok('rival !important 를 이기고 .aeg-card → rgba(16, 24, 38, 0.94) 다크 슬레이트',
    !!card && card.backgroundColor === 'rgba(16, 24, 38, 0.94)', card && card.backgroundColor);
  ok('.aeg-sticky 고정 헤더 → rgba(16, 24, 38, 0.97) · .aeg-play 오버레이 → rgba(16, 24, 38, 0.97) · .aeg-actions → rgba(11, 17, 29, 0.94)',
    cs('#aquaEggModal .aeg-sticky').backgroundColor === 'rgba(16, 24, 38, 0.97)' &&
    cs('#aquaEggModal .aeg-play').backgroundColor === 'rgba(16, 24, 38, 0.97)' &&
    cs('#aquaEggModal .aeg-actions').backgroundColor === 'rgba(11, 17, 29, 0.94)');
  ok('.aeg-tier 활성 — rival 흰색(#FFFFFF) 탈출, 다크 슬레이트 그라데이션(rgba(48, 66, 98…))',
    /rgba\(48, 66, 98/.test(cs('#aquaEggModal .aeg-tier.on').backgroundImage) && cs('#aquaEggModal .aeg-tier.on').backgroundColor !== 'rgb(255, 255, 255)');
  ok('닫기 ✕(.aeg-x) → rgba(28, 40, 62, 0.94) 다크 글라스 · .aeg-info → rgba(12, 19, 32, 0.86)',
    cs('#aquaEggModal .aeg-x').backgroundColor === 'rgba(28, 40, 62, 0.94)' && cs('#aquaEggModal .aeg-info').backgroundColor === 'rgba(12, 19, 32, 0.86)');
  ok('부화 결과 NEW 타일(.aeg-rc.new) → 다크 골드 그라데이션 rgba(64, 56, 36… · .aeg-result → rgba(12, 19, 32, 0.86)',
    /rgba\(64, 56, 36/.test(cs('#aquaEggModal .aeg-rc.new').backgroundImage) && cs('#aquaEggModal .aeg-result').backgroundColor === 'rgba(12, 19, 32, 0.86)');
  ok('도감 카드 잠김(.aeg-fcard.locked) → opacity 1 미만', parseFloat(cs('#aquaEggModal .aeg-fcard.locked').opacity) < 1, cs('#aquaEggModal .aeg-fcard.locked').opacity);
  /* 인라인 style(background:#FAF8F4)은 jsdom 이 !important 시트 규칙보다 우선 계산하므로(실브라우저는 반대) CSS 원문으로 검증 */
  ok('변종 필터 줄(인라인 background:#FAF8F4) → rgba(11, 17, 29, .92) !important 로 덮음',
    /#aquaEggModal \.aeg-fish > div\[style\] \{\s*\n\s*background: rgba\(11, 17, 29, \.92\) !important;/.test(CSSX));

  /* 변종 필터 — 인라인 background:#FFFFFF(비활성) / #1E5B52(활성) 판별 */
  const vfAll = d.querySelector('#aquaEggModal [data-aeg-vf="all"]');
  const vfRare = d.querySelector('#aquaEggModal [data-aeg-vf="rare"]');
  const act = d.querySelectorAll('#aquaEggModal [data-aeg-vf]:not([style*="background:#FFFFFF"])');
  ok('변종 필터 활성 판별 — :not([style*="background:#FFFFFF"]) 가 활성 1개(전체)만 잡고, 활성 규칙이 골드 CTA 로 덮는다',
    act.length === 1 && act[0] === vfAll && vfRare.matches('#aquaEggModal [data-aeg-vf]:not([style*="background:#FFFFFF"])') === false &&
    /\[data-aeg-vf\]:not\(\[style\*="background:#FFFFFF"\]\) \{\s*\n\s*background: var\(--v170a-gold-btn\) !important;/.test(CSSX),
    [act.length]);

  ok('물고기 선택(#aquaFishPick) 카드창 → rgba(16, 24, 38, 0.95) · 8인 방(.aqr-card) → rgba(16, 24, 38, 0.95)',
    cs('#aquaFishPick .aqpk-card-w').backgroundColor === 'rgba(16, 24, 38, 0.95)' && cs('#aquaRoomModal .aqr-card').backgroundColor === 'rgba(16, 24, 38, 0.95)');
  ok('상점(상세 정보) 드로어 — 아쿠아(#arcadePlay[data-game=aqua])에서만 rgba(16, 24, 38, 0.96) · rival v59m-buy.can 위에 !important 규칙 존재',
    cs('#arcadePlay[data-game="aqua"] #v59InfoDrawer .v59-info-sheet').backgroundColor === 'rgba(16, 24, 38, 0.96)' &&
    /#v59InfoDrawer#v59InfoDrawer \.v59m-buy\.can \{\s*\n\s*background: var\(--v170a-gold-btn\) !important;/.test(CSSX),
    cs('#arcadePlay[data-game="aqua"] #v59InfoDrawer .v59-info-sheet').backgroundColor);

  /* 스코프 격리 — 같은 드로어가 타일 트리오(타 게임)에서는 우리 규칙을 받지 않는다 */
  d.getElementById('arcadePlay').setAttribute('data-game', 'tileking');
  const other = cs('#arcadePlay[data-game="tileking"] #v59InfoDrawer .v59-info-sheet');
  ok('아쿠아 스코프 격리 — data-game="tileking" 드로어는 우리 슬레이트 rgba(16, 24, 38, .96)·v59m-buy.can 골드를 받지 않는다',
    !!other && other.backgroundColor !== 'rgba(16, 24, 38, 0.96)' && !/--v170a/.test(other.backgroundImage) &&
    !/--v170a/.test(cs('#arcadePlay[data-game="tileking"] #v59InfoDrawer .v59m-buy.can').backgroundImage));
  d.getElementById('arcadePlay').setAttribute('data-game', 'aqua');

  /* 핵심 셀렉터가 실제 마크업에 매칭되는지 (전수) */
  let hit = 0, miss = [];
  for (const head of ruleHeads(CSSX)) {
    for (let s of selectorsOf(head)) {
      if (/::-webkit-scrollbar/.test(s)) continue;
      s = s.replace(/::(before|after)/g, '').replace(/:(hover|active|focus-visible|disabled|empty|first-child|only-child|focus)\b/g, '').trim();
      if (!s) continue;
      try { if (d.querySelectorAll(s).length > 0) hit++; else miss.push(s); } catch (e) { miss.push('ERR ' + s + ' ' + e.message); }
    }
  }
  ok('모든 CSS 셀렉터가 실제 마크업 샘플에 최소 1개 매칭 (miss 0)', miss.length === 0 && hit >= 130, { hit, miss: miss.slice(0, 5) });
  try { dom.window.close(); } catch (e) {}

  console.log('\n==================================================');
  console.log('v170-aqua-modals  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  console.log('RESULT: PASS (exit 0)');
})();
